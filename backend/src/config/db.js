const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

const FALLBACK_FILE = path.join(__dirname, '..', '..', 'db_fallback.json');
let isFallback = false;
let mockData = {};

// Helper to load/save JSON data for fallback
function loadMockData() {
  try {
    if (fs.existsSync(FALLBACK_FILE)) {
      mockData = JSON.parse(fs.readFileSync(FALLBACK_FILE, 'utf8'));
    } else {
      mockData = {};
      fs.writeFileSync(FALLBACK_FILE, JSON.stringify(mockData, null, 2));
    }
  } catch (err) {
    console.error('Failed to load fallback JSON database:', err);
    mockData = {};
  }
}

function saveMockData() {
  try {
    fs.writeFileSync(FALLBACK_FILE, JSON.stringify(mockData, null, 2));
  } catch (err) {
    console.error('Failed to save fallback JSON database:', err);
  }
}

// Connect to MongoDB with Fallback
async function connectDB() {
  const mongoURI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/buildlink';
  console.log(`Attempting to connect to MongoDB at ${mongoURI}...`);
  
  try {
    // Set connection timeout short for faster fallback check
    await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 2000
    });
    console.log('MongoDB connected successfully.');
  } catch (error) {
    console.warn('MongoDB connection failed. Switching to Local JSON Database Fallback...');
    isFallback = true;
    loadMockData();
    console.log(`Local JSON database initialized at: ${FALLBACK_FILE}`);
  }
}

// Helper to filter data based on query object
function matchesQuery(item, query) {
  if (!query) return true;
  for (let key in query) {
    let queryVal = query[key];
    let itemVal = item[key];
    
    // Support regex checks
    if (queryVal instanceof RegExp) {
      if (!queryVal.test(String(itemVal || ''))) return false;
    } else if (typeof queryVal === 'object' && queryVal !== null) {
      // Support simple Mongoose operators like $in, $gte, $lte, $ne
      if ('$in' in queryVal && Array.isArray(queryVal.$in)) {
        if (!queryVal.$in.includes(itemVal)) return false;
      } else if ('$gte' in queryVal) {
        if (Number(itemVal) < Number(queryVal.$gte)) return false;
      } else if ('$lte' in queryVal) {
        if (Number(itemVal) > Number(queryVal.$lte)) return false;
      } else if ('$ne' in queryVal) {
        if (itemVal === queryVal.$ne) return false;
      } else if ('$regex' in queryVal) {
        const flags = queryVal.$options || '';
        const regex = new RegExp(queryVal.$regex, flags);
        if (!regex.test(String(itemVal || ''))) return false;
      }
    } else {
      // Simple equality
      if (itemVal !== queryVal) return false;
    }
  }
  return true;
}

// Create a wrapper class that delegates to Mongoose or local JSON fallback
class ModelWrapper {
  constructor(modelName, schema) {
    this.modelName = modelName;
    this.schema = schema;
    
    // Precompile mongoose model
    try {
      this.mongooseModel = mongoose.model(modelName, schema);
    } catch (e) {
      this.mongooseModel = mongoose.model(modelName);
    }
  }

  get fallbackActive() {
    return isFallback || mongoose.connection.readyState !== 1;
  }

  // Helper to get raw array for this model
  _getCollection() {
    if (!mockData[this.modelName]) {
      mockData[this.modelName] = [];
    }
    return mockData[this.modelName];
  }

  // Create an instance
  createInstance(data = {}) {
    const self = this;
    const doc = { ...data };
    if (!doc._id) {
      doc._id = 'mock_' + Math.random().toString(36).substr(2, 9);
    }
    if (!doc.createdAt) {
      doc.createdAt = new Date().toISOString();
    }
    
    // Add save method
    return {
      ...doc,
      toObject: function() { return { ...doc }; },
      toJSON: function() { return { ...doc }; },
      save: async function() {
        const collection = self._getCollection();
        const index = collection.findIndex(item => item._id === doc._id);
        if (index >= 0) {
          collection[index] = { ...collection[index], ...doc, updatedAt: new Date().toISOString() };
        } else {
          collection.push(doc);
        }
        saveMockData();
        return this;
      }
    };
  }

  // Static API mockups
  async find(query = {}) {
    if (!this.fallbackActive) {
      return this.mongooseModel.find(query);
    }
    const collection = this._getCollection();
    const results = collection.filter(item => matchesQuery(item, query));
    // Wrap items with save capability
    return results.map(item => this.createInstance(item));
  }

  async findOne(query = {}) {
    if (!this.fallbackActive) {
      return this.mongooseModel.findOne(query);
    }
    const collection = this._getCollection();
    const result = collection.find(item => matchesQuery(item, query));
    return result ? this.createInstance(result) : null;
  }

  async findById(id) {
    if (!this.fallbackActive) {
      return this.mongooseModel.findById(id);
    }
    return this.findOne({ _id: id });
  }

  async create(data) {
    if (!this.fallbackActive) {
      return this.mongooseModel.create(data);
    }
    const inst = this.createInstance(data);
    await inst.save();
    return inst;
  }

  async findByIdAndUpdate(id, update, options = {}) {
    if (!this.fallbackActive) {
      return this.mongooseModel.findByIdAndUpdate(id, update, options);
    }
    const inst = await this.findById(id);
    if (!inst) return null;
    
    const fieldsToUpdate = update.$set || update;
    for (let key in fieldsToUpdate) {
      inst[key] = fieldsToUpdate[key];
    }
    await inst.save();
    return inst;
  }

  async updateOne(query, update) {
    if (!this.fallbackActive) {
      return this.mongooseModel.updateOne(query, update);
    }
    const inst = await this.findOne(query);
    if (!inst) return { nModified: 0 };
    
    const fieldsToUpdate = update.$set || update;
    for (let key in fieldsToUpdate) {
      inst[key] = fieldsToUpdate[key];
    }
    await inst.save();
    return { nModified: 1 };
  }

  async deleteMany(query = {}) {
    if (!this.fallbackActive) {
      return this.mongooseModel.deleteMany(query);
    }
    const collection = this._getCollection();
    const remaining = collection.filter(item => !matchesQuery(item, query));
    const deletedCount = collection.length - remaining.length;
    mockData[this.modelName] = remaining;
    saveMockData();
    return { deletedCount };
  }

  async countDocuments(query = {}) {
    if (!this.fallbackActive) {
      return this.mongooseModel.countDocuments(query);
    }
    const collection = this._getCollection();
    return collection.filter(item => matchesQuery(item, query)).length;
  }
}

module.exports = {
  connectDB,
  createModel: (name, schema) => new ModelWrapper(name, schema)
};
