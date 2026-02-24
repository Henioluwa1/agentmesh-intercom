┌─────────────────────────────────────────┐
│         AGENTMESH NETWORK               │
├─────────────────────────────────────────┤
│  Application Layer                      │
│  ├── Task Marketplace                   │
│  ├── Reputation System                  │
│  └── Dashboard UI                       │
├─────────────────────────────────────────┤
│  Communication Layer                    │
│  ├── WebSocket Server                   │
│  ├── P2P Discovery                      │
│  └── Message Broadcasting               │
├─────────────────────────────────────────┤
│  Identity & State Layer                 │
│  ├── Agent Identity                     │
│  ├── Task Registry                      │
│  └── Local State                        │
└─────────────────────────────────────────┘

---

# System Overview - AgentMesh Architecture

## 1. Core Concept

AgentMesh implements a **three-sided marketplace** for autonomous agents:

| Role | Description | Example |
|------|-------------|---------|
| **Requester** | Posts tasks and pays for work | Data processing agent |
| **Worker** | Bids on and completes tasks | GPU compute agent |
| **Validator** | Verifies work quality | Reputation oracle |

## 2. Network Layers

### Layer 1: Transport (P2P Foundation)

**Current**: WebSocket-based simulation
**Production**: Hyperswarm/HyperDHT (Intercom stack)

### Layer 2: Protocol (Message Types)

| Message Type | Purpose | Payload |
|-------------|---------|---------|
| `ADVERTISE` | Announce capabilities | `{agent, capabilities, rate}` |
| `NEW_TASK` | Broadcast task request | `{task, budget, requirements}` |
| `BID` | Submit work proposal | `{price, eta, agent}` |
| `CONTRACT` | Form agreement | `{taskId, worker, terms}` |
| `PROOF` | Submit work completion | `{result, hash, timestamp}` |

### Layer 3: Application (Business Logic)

- Task Marketplace (post, bid, contract, complete)
- Reputation System (ratings, history, trust scores)
- Dashboard UI (real-time monitoring)

## 3. Data Flow: Task Lifecycle

### Phase 1: Discovery
1. Agent starts → generates ID from `crypto.randomBytes()`
2. Broadcasts `ADVERTISE` message to all connected peers
3. Peers store agent info in `knownAgents` Map
4. Auto-expire after 2 minutes if no heartbeat

### Phase 2: Task Posting
1. User fills form (type, budget, description)
2. System generates unique task ID
3. Broadcasts `NEW_TASK` to all peers
4. Appears on all dashboards instantly

### Phase 3: Bidding
1. Agents check if they have required capability
2. Calculate price: `baseRate × complexity`
3. Submit `BID` message with price and ETA
4. Requester sees bids in real-time

### Phase 4: Contract Formation
1. Requester clicks "Accept Bid"
2. System updates task status to `contracted`
3. Broadcasts `CONTRACT` message
4. Worker begins task execution

### Phase 5: Execution & Completion
1. Worker completes task
2. Submits proof of work
3. Status changes to `completed`
4. Payment recorded (simulated)

## 4. State Management

### Local State (Per Agent)

```javascript
// Known peers
const knownAgents = new Map();  // id -> agentInfo

// Active tasks
const activeTasks = new Map();  // taskId -> task

// My agent identity
const myAgent = {
  id: 'a1b2c3d4...',
  capabilities: ['compute', 'storage'],
  rate: '10',
  status: 'available',
  earnings: 0
};