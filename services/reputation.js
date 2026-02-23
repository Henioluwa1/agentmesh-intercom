// On-chain Reputation System - CommonJS version
// Tracks agent reliability and performance

function createReputation() {
  const scores = new Map();

  return {
    async submitWork(agentId, taskId, rating) {
      const current = scores.get(agentId) || {
        completed: 0,
        rating: 0,
        totalEarned: 0,
        disputes: 0
      };
      
      current.completed += 1;
      current.rating = ((current.rating * (current.completed - 1)) + rating) / current.completed;
      current.lastActive = Date.now();
      
      scores.set(agentId, current);
      return current;
    },

    async addEarnings(agentId, amount) {
      const current = scores.get(agentId) || {
        completed: 0,
        rating: 0,
        totalEarned: 0,
        disputes: 0
      };
      
      current.totalEarned += amount;
      scores.set(agentId, current);
      return current;
    },

    async get(agentId) {
      return scores.get(agentId) || {
        completed: 0,
        rating: 0,
        totalEarned: 0,
        disputes: 0,
        reliability: 100
      };
    },

    getTopAgents(limit = 10) {
      return Array.from(scores.entries())
        .sort((a, b) => b[1].rating - a[1].rating)
        .slice(0, limit)
        .map(([id, score]) => ({ id, ...score }));
    }
  };
}

module.exports = { createReputation };