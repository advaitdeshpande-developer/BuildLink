const socketIo = require('socket.io');
const { Booking, Supplier, User, Notification, ChatMessage, SupplierLocation } = require('../models/models');
const { findAndRankSuppliers } = require('../services/allocationService');

// Map of userId -> Socket instance
const activeSockets = new Map();
let ioInstance = null;

// Helper to send a push notification and save it to the DB
async function sendNotification(userId, title, message, type = 'info') {
  try {
    // 1. Save to DB
    const notif = await Notification.create({
      userId,
      title,
      message,
      type,
      read: false
    });

    // 2. Emit if socket is active
    const socket = activeSockets.get(userId);
    if (socket) {
      socket.emit('notification', notif);
    }
    return notif;
  } catch (err) {
    console.error('Failed to create/send notification:', err);
  }
}

// Coordinate the supplier allocation loop
async function startAllocationEngine(bookingId) {
  if (!ioInstance) return;

  try {
    const booking = await Booking.findById(bookingId);
    if (!booking) return;

    booking.status = 'searching';
    await booking.save();

    // Notify Resident
    const residentSocket = activeSockets.get(booking.residentId);
    if (residentSocket) {
      residentSocket.emit('booking_status_updated', {
        bookingId,
        status: 'searching',
        message: 'Looking for nearby suppliers...'
      });
    }

    let searchRadius = 5; // Start at 5km
    const maxSearchRadius = 25; // Expand up to 25km
    let assigned = false;
    let attemptedSupplierIds = new Set();

    while (!assigned && searchRadius <= maxSearchRadius) {
      // Find eligible ranked suppliers within current radius
      const lat = booking.location.lat;
      const lng = booking.location.lng;
      
      const ranked = await findAndRankSuppliers(lat, lng, booking.category, searchRadius);
      
      // Filter out suppliers we already attempted in this loop
      const freshSuppliers = ranked.filter(s => !attemptedSupplierIds.has(s.supplierId));

      if (freshSuppliers.length === 0) {
        // No new suppliers found. Expand radius and wait
        searchRadius += 5;
        if (residentSocket) {
          residentSocket.emit('booking_status_updated', {
            bookingId,
            status: 'searching',
            message: `Expanding search radius to ${searchRadius}km...`
          });
        }
        await new Promise(resolve => setTimeout(resolve, 2000));
        continue;
      }

      // Try suppliers in priority order
      for (const candidate of freshSuppliers) {
        const supplierId = candidate.supplierId;
        attemptedSupplierIds.add(supplierId);

        // Notify the specific supplier
        const supplierSocket = activeSockets.get(supplierId);
        if (supplierSocket) {
          supplierSocket.emit('booking_invitation', {
            bookingId: booking._id,
            category: booking.category,
            description: booking.description,
            price: booking.price,
            distance: candidate.distance,
            priorityScore: candidate.priorityScore,
            location: booking.location
          });

          // Wait up to 15 seconds for acceptance (we use a promise check or short timeout)
          let accepted = false;
          let timeoutFinished = false;

          const acceptListener = async (data) => {
            if (data.bookingId === bookingId.toString() && data.action === 'accept') {
              accepted = true;
            }
          };

          supplierSocket.on('respond_invitation', acceptListener);

          // Sleep 15 seconds or until accepted
          for (let tick = 0; tick < 30; tick++) {
            if (accepted) break;
            await new Promise(resolve => setTimeout(resolve, 500)); // 30 ticks of 500ms = 15s
          }

          supplierSocket.off('respond_invitation', acceptListener);

          if (accepted) {
            // Supplier accepted! Confirm allocation
            booking.supplierId = supplierId;
            booking.status = 'allocated';
            await booking.save();

            // Notify Resident
            if (residentSocket) {
              residentSocket.emit('booking_status_updated', {
                bookingId,
                status: 'allocated',
                supplierId,
                message: `Supplier allocated! Assigned to ${candidate.supplierDetails.name}.`
              });
            }

            // Notify Supplier
            supplierSocket.emit('booking_status_updated', {
              bookingId,
              status: 'allocated',
              message: 'You have been assigned to the request.'
            });

            // Send formal notifications
            await sendNotification(booking.residentId, 'Supplier Found', `Supplier is allocated for your ${booking.category} request.`, 'payment');
            await sendNotification(supplierId, 'Job Confirmed', `You have been allocated a ${booking.category} job.`, 'info');

            assigned = true;
            break;
          } else {
            // Timeout or rejected. Notify this supplier they missed it, move to next
            supplierSocket.emit('invitation_expired', { bookingId });
          }
        }
      }

      if (assigned) break;

      // Expand radius if all candidates in this circle failed
      searchRadius += 5;
    }

    if (!assigned) {
      // Loop finished and no supplier accepted
      booking.status = 'cancelled';
      await booking.save();

      if (residentSocket) {
        residentSocket.emit('booking_status_updated', {
          bookingId,
          status: 'cancelled',
          message: 'No available suppliers found in your area. Please try again later.'
        });
      }
      await sendNotification(booking.residentId, 'Request Failed', `We couldn't locate an available supplier for your ${booking.category} request.`, 'alert');
    }

  } catch (err) {
    console.error('Error in supplier allocation engine:', err);
  }
}

function initSocket(server) {
  ioInstance = socketIo(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST']
    }
  });

  ioInstance.on('connection', (socket) => {
    let currentUserId = null;

    // Register user socket connection mapping
    socket.on('register', async ({ userId }) => {
      currentUserId = userId;
      activeSockets.set(userId, socket);
      console.log(`Socket client registered: User ID ${userId} -> Socket ID ${socket.id}`);
      
      // Update supplier online status if they connect
      const user = await User.findById(userId);
      if (user && user.role === 'supplier') {
        await Supplier.updateOne({ userId }, { availabilityStatus: 'online' });
      }
    });

    // Handle real-time chat room entry
    socket.on('join_chat', ({ bookingId }) => {
      socket.join(`chat_${bookingId}`);
      console.log(`Socket ${socket.id} joined chat room: chat_${bookingId}`);
    });

    // Receive message, save to db and broadcast to chat room
    socket.on('chat_message', async ({ bookingId, senderId, message }) => {
      try {
        const msg = await ChatMessage.create({
          bookingId,
          senderId,
          message,
          timestamp: new Date()
        });

        ioInstance.to(`chat_${bookingId}`).emit('chat_message_received', msg);
        
        // Find recipient to notify
        const booking = await Booking.findById(bookingId);
        if (booking) {
          const recipientId = booking.residentId === senderId ? booking.supplierId : booking.residentId;
          if (recipientId) {
            await sendNotification(
              recipientId, 
              'New Message', 
              `You have a new message regarding your ${booking.category} booking.`,
              'info'
            );
          }
        }
      } catch (err) {
        console.error('Error handling chat socket transmission:', err);
      }
    });

    // Handle live coordinates transmission
    socket.on('update_location', async ({ supplierId, lat, lng }) => {
      try {
        // Update database location
        await Supplier.updateOne({ userId: supplierId }, { location: { lat, lng } });
        await SupplierLocation.updateOne(
          { supplierId },
          { lat, lng },
          { upsert: true }
        );

        // Find active bookings for this supplier to push coordinates to resident
        const activeBookings = await Booking.find({
          supplierId,
          status: { $in: ['allocated', 'accepted', 'started'] }
        });

        activeBookings.forEach(booking => {
          const residentSocket = activeSockets.get(booking.residentId);
          if (residentSocket) {
            residentSocket.emit('supplier_location_updated', {
              bookingId: booking._id,
              supplierId,
              lat,
              lng
            });
          }
        });
      } catch (err) {
        console.error('Error saving supplier telemetry:', err);
      }
    });

    // Society Admin Emergency Broadcast
    socket.on('emergency_broadcast', async ({ societyId, title, message }) => {
      try {
        // Find all residents in the society
        const residents = await Resident.find({ societyId, status: 'approved' });
        
        for (const resident of residents) {
          await sendNotification(
            resident.userId,
            `EMERGENCY: ${title}`,
            message,
            'alert'
          );
        }
      } catch (err) {
        console.error('Emergency broadcast failure:', err);
      }
    });

    socket.on('disconnect', async () => {
      if (currentUserId) {
        activeSockets.delete(currentUserId);
        console.log(`Socket client disconnected: User ID ${currentUserId}`);
        
        // Optionally update availability to offline if supplier disconnects
        const user = await User.findById(currentUserId);
        if (user && user.role === 'supplier') {
          await Supplier.updateOne({ userId: currentUserId }, { availabilityStatus: 'offline' });
        }
      }
    });
  });

  return ioInstance;
}

module.exports = {
  initSocket,
  sendNotification,
  startSupplierAllocation: startAllocationEngine
};
