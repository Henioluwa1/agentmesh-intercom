// Decentralized Task Escrow - CommonJS version
// Manages task lifecycle: bid -> contract -> delivery -> payment

function createEscrow() {
  const activeContracts = new Map();
  const pendingBids = new Map();

  return {
    handleBid(bid, taskId) {
      console.log(`[Escrow] Bid received: ${bid.agent.id} for ${bid.price} TNK`);
      
      if (!pendingBids.has(taskId)) {
        pendingBids.set(taskId, []);
      }
      pendingBids.get(taskId).push(bid);
      return true;
    },

    getBids(taskId) {
      return pendingBids.get(taskId) || [];
    },

    createContract(taskId, workerId, terms) {
      const contract = {
        taskId,
        workerId,
        terms,
        status: 'active',
        createdAt: Date.now(),
        paymentReleased: false
      };
      
      activeContracts.set(taskId, contract);
      console.log(`[Escrow] Contract created: ${taskId}`);
      return contract;
    },

    getContract(taskId) {
      return activeContracts.get(taskId);
    },

    releasePayment(taskId, proofOfWork) {
      const contract = activeContracts.get(taskId);
      if (!contract) return false;

      if (contract.status === 'active' && !contract.paymentReleased) {
        contract.paymentReleased = true;
        contract.completedAt = Date.now();
        contract.proof = proofOfWork;
        
        console.log(`[Escrow] Payment released for ${taskId}`);
        return true;
      }
      return false;
    },

    listActive() {
      return Array.from(activeContracts.values()).filter(c => c.status === 'active');
    }
  };
}

module.exports = { createEscrow };