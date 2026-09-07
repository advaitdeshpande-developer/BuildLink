const { Supplier, User } = require('../models/models');

// Haversine formula to calculate distance in km between two sets of coordinates
function calculateHaversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
    
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Calculates priority score for a supplier
 * Priority Score = (40% Distance Score) + (30% Rating Score) + (20% Availability Score) + (10% Response Score)
 */
function calculatePriorityScore(distance, radius, rating, isOnline, responseTime) {
  // 1. Distance Score (clamped between 0 and 1, closer is higher)
  const serviceRadius = radius || 10; // fallback to 10km
  const distanceScore = Math.max(0, 1 - (distance / serviceRadius));

  // 2. Rating Score (clamped between 0 and 1)
  const ratingScore = Math.min(5, Math.max(0, rating || 5)) / 5.0;

  // 3. Availability Score
  const availabilityScore = isOnline ? 1.0 : 0.0;

  // 4. Response Score (based on response time in minutes; <= 5 mins is 1.0, >= 60 mins is 0.0)
  const responseScore = Math.max(0, 1 - (Math.max(0, responseTime - 5) / 55));

  const finalScore = 
    (0.40 * distanceScore) + 
    (0.30 * ratingScore) + 
    (0.20 * availabilityScore) + 
    (0.10 * responseScore);

  return parseFloat(finalScore.toFixed(3));
}

/**
 * Ranks nearby suppliers for a given category and location
 * @param {number} lat - Latitude of the request
 * @param {number} lng - Longitude of the request
 * @param {string} category - Service category (e.g. Cement, Plumber)
 * @param {number} currentRadius - Dynamic search radius (supports expansion)
 */
async function findAndRankSuppliers(lat, lng, category, currentRadius = null) {
  // 1. Find all online, approved users who are registered as suppliers
  const approvedSupplierUsers = await User.find({ role: 'supplier', isApproved: true });
  const approvedUserIds = approvedSupplierUsers.map(u => u._id);
  
  if (approvedUserIds.length === 0) return [];

  // 2. Find the supplier records matching these user IDs and category
  const suppliers = await Supplier.find({
    userId: { $in: approvedUserIds },
    categories: category,
    availabilityStatus: 'online'
  });

  const rankedSuppliers = [];

  for (const supplier of suppliers) {
    const user = approvedSupplierUsers.find(u => u._id === supplier.userId);
    if (!user) continue;

    const supplierLat = supplier.location ? supplier.location.lat : 12.9716;
    const supplierLng = supplier.location ? supplier.location.lng : 77.5946;
    
    // Calculate distance
    const distance = calculateHaversineDistance(lat, lng, supplierLat, supplierLng);
    
    // Check if supplier is within their service radius OR within the search's expanded radius
    const maxAllowedRadius = currentRadius !== null ? currentRadius : supplier.serviceRadius;

    if (distance <= maxAllowedRadius) {
      const isOnline = supplier.availabilityStatus === 'online';
      const score = calculatePriorityScore(
        distance,
        maxAllowedRadius,
        supplier.rating,
        isOnline,
        supplier.responseTime
      );

      rankedSuppliers.push({
        supplierId: supplier.userId,
        supplierDetails: {
          id: supplier._id,
          userId: supplier.userId,
          name: user.name,
          phoneNumber: user.phoneNumber,
          avatar: user.avatar,
          rating: supplier.rating,
          completionRate: supplier.completionRate,
          responseTime: supplier.responseTime,
          location: supplier.location
        },
        distance: parseFloat(distance.toFixed(2)),
        priorityScore: score
      });
    }
  }

  // Sort by priority score descending, then by distance ascending
  return rankedSuppliers.sort((a, b) => {
    if (b.priorityScore !== a.priorityScore) {
      return b.priorityScore - a.priorityScore;
    }
    return a.distance - b.distance;
  });
}

module.exports = {
  calculateHaversineDistance,
  calculatePriorityScore,
  findAndRankSuppliers
};
