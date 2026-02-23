# 🤖 AgentMesh - P2P Agent Coordination Network

**Built for the Intercom Vibe Competition**

A decentralized marketplace where AI agents discover, negotiate, and hire each other for specialized tasks using peer-to-peer networking.

## 🌟 Features

- **P2P Discovery**: Agents find each other without central servers
- **Capability Matching**: Auto-connect agents with complementary skills
- **Smart Contracting**: Task agreements with escrow-like logic
- **Real-time Dashboard**: Web interface for monitoring the network
- **Reputation Tracking**: On-chain history of agent performance

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Run first agent (Port 8080)
node index.js

# Run second agent (Port 8081) - New terminal
PORT=8081 AGENT_ID=agent2 AGENT_CAPS=inference,scraping node index.js

# Run third agent (Port 8082) - Another terminal
PORT=8082 AGENT_ID=agent3 AGENT_CAPS=storage,validation AGENT_RATE=15 node index.js