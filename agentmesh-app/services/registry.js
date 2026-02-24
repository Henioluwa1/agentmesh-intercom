// P2P Agent Registry - CommonJS version
// Maintains local view of available agents in the network

function createRegistry() {
  const agents = new Map();
  const timeouts = new Map();

  return {
    register(peerPublicKey, agentInfo) {
      const id = agentInfo.id;
      
      agents.set(id, {
        ...agentInfo,
        peerKey: peerPublicKey,
        lastSeen: Date.now()
      });

      if (timeouts.has(id)) {
        clearTimeout(timeouts.get(id));
      }

      // Expire agents after 2 minutes
      const timeout = setTimeout(() => {
        console.log(`[-] Agent ${id} expired`);
        agents.delete(id);
        timeouts.delete(id);
      }, 120000);
      
      timeouts.set(id, timeout);
      
      return agents.get(id);
    },

    updateLastSeen(id) {
      const agent = agents.get(id);
      if (agent) {
        agent.lastSeen = Date.now();
      }
    },

    list() {
      return Array.from(agents.values());
    },

    findByCapability(cap) {
      return this.list().filter(a => a.capabilities.includes(cap));
    },

    get(id) {
      return agents.get(id);
    },

    remove(id) {
      if (timeouts.has(id)) {
        clearTimeout(timeouts.get(id));
        timeouts.delete(id);
      }
      return agents.delete(id);
    },

    count() {
      return agents.size;
    }
  };
}

module.exports = { createRegistry };