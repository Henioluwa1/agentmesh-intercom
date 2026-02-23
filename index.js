const { createServer } = require('http');
const { WebSocketServer } = require('ws');
const { randomBytes } = require('crypto');

// AgentMesh - P2P Agent Coordination Network
// CommonJS version for competition submission

console.log(`
╔════════════════════════════════════════╗
║     🤖 AGENTMESH P2P MARKETPLACE       ║
║         (Intercom Competition)          ║
╚════════════════════════════════════════╝
`);

// Helper function to generate random hex ID
function generateId(length = 8) {
  return randomBytes(length).toString('hex');
}

// Configuration
const PORT = process.env.PORT || 8080;
const AGENT_ID = process.env.AGENT_ID || generateId(8);
const AGENT_CAPS = (process.env.AGENT_CAPS || 'compute,storage').split(',');
const AGENT_RATE = process.env.AGENT_RATE || '10';

// State management
const knownAgents = new Map();
const activeTasks = new Map();
const myAgent = {
  id: AGENT_ID,
  capabilities: AGENT_CAPS,
  rate: AGENT_RATE,
  status: 'available',
  address: `agent://${AGENT_ID}`,
  lastSeen: Date.now()
};

console.log(`Agent ID: ${AGENT_ID}`);
console.log(`Capabilities: ${AGENT_CAPS.join(', ')}`);
console.log(`Rate: ${AGENT_RATE} TNK/hour`);
console.log(`WebSocket: ws://localhost:${PORT}`);
console.log('');

// Create HTTP server
const server = createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  
  if (req.url === '/') {
    res.writeHead(200, {'Content-Type': 'text/html'});
    res.end(getDashboardHTML());
  } else if (req.url === '/api/status') {
    res.writeHead(200, {'Content-Type': 'application/json'});
    res.end(JSON.stringify({
      agent: myAgent,
      peers: Array.from(knownAgents.values()),
      tasks: Array.from(activeTasks.values())
    }));
  } else {
    res.writeHead(404);
    res.end('Not found');
  }
});

// WebSocket server
const wss = new WebSocketServer({ server });

wss.on('connection', (ws) => {
  console.log('[WS] Dashboard connected');
  
  // Send initial state
  ws.send(JSON.stringify({
    type: 'init',
    agent: myAgent,
    agents: Array.from(knownAgents.values())
  }));
  
  ws.on('message', (data) => {
    try {
      const cmd = JSON.parse(data);
      handleCommand(cmd, ws);
    } catch (e) {
      ws.send(JSON.stringify({type: 'error', message: e.message}));
    }
  });
});

// Command handler
function handleCommand(cmd, ws) {
  switch(cmd.action) {
    case 'advertise':
      broadcastAdvertisement();
      ws.send(JSON.stringify({type: 'log', message: 'Advertisement broadcasted to P2P network'}));
      break;
      
    case 'post-task':
      const taskId = generateId(16);
      const task = {
        id: taskId,
        type: cmd.task.type,
        budget: cmd.task.budget,
        description: cmd.task.description,
        requester: AGENT_ID,
        status: 'open',
        bids: [],
        createdAt: Date.now()
      };
      activeTasks.set(taskId, task);
      broadcastToPeers({type: 'NEW_TASK', task});
      ws.send(JSON.stringify({type: 'task-posted', taskId}));
      console.log(`[Task] Posted: ${taskId} (${cmd.task.type})`);
      break;
      
    case 'bid':
      const targetTask = activeTasks.get(cmd.taskId);
      if (targetTask && myAgent.capabilities.includes(targetTask.type)) {
        const bid = {
          agent: myAgent,
          price: calculatePrice(targetTask),
          timestamp: Date.now()
        };
        targetTask.bids.push(bid);
        broadcastToPeers({type: 'BID', taskId: cmd.taskId, bid});
        ws.send(JSON.stringify({type: 'log', message: `Bid submitted for ${cmd.taskId}`}));
      }
      break;
      
    case 'accept-bid':
      const contract = activeTasks.get(cmd.taskId);
      if (contract) {
        contract.status = 'contracted';
        contract.worker = cmd.workerId;
        contract.contractedAt = Date.now();
        broadcastToPeers({type: 'CONTRACT', task: contract});
        ws.send(JSON.stringify({type: 'contract-formed', taskId: cmd.taskId}));
        console.log(`[Contract] Formed: ${cmd.taskId} with ${cmd.workerId}`);
      }
      break;
      
    case 'complete-task':
      const completed = activeTasks.get(cmd.taskId);
      if (completed) {
        completed.status = 'completed';
        completed.completedAt = Date.now();
        broadcastToPeers({type: 'COMPLETED', task: completed});
        ws.send(JSON.stringify({type: 'task-completed', taskId: cmd.taskId}));
        console.log(`[Task] Completed: ${cmd.taskId}`);
      }
      break;
      
    case 'list-agents':
      ws.send(JSON.stringify({
        type: 'agent-list', 
        agents: Array.from(knownAgents.values())
      }));
      break;
      
    case 'get-tasks':
      ws.send(JSON.stringify({
        type: 'task-list',
        tasks: Array.from(activeTasks.values())
      }));
      break;
  }
}

function broadcastAdvertisement() {
  console.log(`[P2P] Broadcasting advertisement...`);
  const advert = {
    type: 'ADVERTISE',
    agent: myAgent,
    timestamp: Date.now()
  };
  broadcastToPeers(advert);
}

function broadcastToPeers(message) {
  wss.clients.forEach(client => {
    if (client.readyState === 1) {
      client.send(JSON.stringify(message));
    }
  });
}

function calculatePrice(task) {
  const base = parseInt(myAgent.rate);
  const complexity = task.description && task.description.length > 50 ? 2 : 1;
  return base * complexity;
}

// Simulate P2P network discovery
setInterval(() => {
  if (Math.random() > 0.7 && knownAgents.size < 5) {
    const fakeAgent = {
      id: generateId(8),
      capabilities: ['inference', 'scraping', 'compute'],
      rate: (5 + Math.floor(Math.random() * 20)).toString(),
      status: 'available',
      lastSeen: Date.now()
    };
    knownAgents.set(fakeAgent.id, fakeAgent);
    broadcastToPeers({type: 'AGENT_JOINED', agent: fakeAgent});
    console.log(`[P2P] Discovered agent: ${fakeAgent.id.slice(0, 16)}...`);
  }
}, 15000);

// Dashboard HTML
function getDashboardHTML() {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>AgentMesh - P2P Agent Marketplace</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { 
      font-family: 'Courier New', monospace; 
      background: #0a0a0a; 
      color: #00ff00;
      padding: 20px;
      line-height: 1.6;
    }
    .header { 
      border-bottom: 2px solid #00ff00; 
      padding-bottom: 10px; 
      margin-bottom: 20px;
    }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px; }
    .panel { 
      border: 1px solid #00ff00; 
      padding: 15px; 
      background: #111;
    }
    .agent-card, .task-card {
      background: #1a1a1a;
      border: 1px solid #333;
      padding: 10px;
      margin: 5px 0;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    button {
      background: #00ff00;
      color: #000;
      border: none;
      padding: 8px 16px;
      cursor: pointer;
      font-family: inherit;
      font-weight: bold;
      margin: 2px;
    }
    button:hover { background: #00cc00; }
    button.secondary { background: #333; color: #00ff00; border: 1px solid #00ff00; }
    input, select, textarea {
      background: #222;
      border: 1px solid #00ff00;
      color: #00ff00;
      padding: 8px;
      font-family: inherit;
      width: 100%;
      margin: 5px 0;
    }
    .log {
      height: 250px;
      overflow-y: auto;
      background: #000;
      padding: 10px;
      font-size: 12px;
      border: 1px solid #333;
      font-family: monospace;
    }
    .status { color: #ffff00; }
    .success { color: #00ff00; }
    .error { color: #ff0000; }
    .info { color: #00ffff; }
    .badge {
      background: #00ff00;
      color: #000;
      padding: 2px 6px;
      font-size: 10px;
      border-radius: 3px;
      margin-left: 5px;
    }
    .stats {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
      margin: 10px 0;
    }
    .stat-box {
      background: #1a1a1a;
      padding: 10px;
      text-align: center;
      border: 1px solid #333;
    }
    .stat-value { font-size: 24px; color: #00ff00; }
    .stat-label { font-size: 10px; color: #888; }
  </style>
</head>
<body>
  <div class="header">
    <h1>🤖 AGENTMESH MARKETPLACE</h1>
    <p>P2P Agent Coordination Network | Status: <span class="success" id="conn-status">Connecting...</span></p>
  </div>

  <div class="grid">
    <div class="panel">
      <h2>My Agent Profile</h2>
      <div class="stats">
        <div class="stat-box">
          <div class="stat-value" id="stat-agents">0</div>
          <div class="stat-label">PEERS</div>
        </div>
        <div class="stat-box">
          <div class="stat-value" id="stat-tasks">0</div>
          <div class="stat-label">TASKS</div>
        </div>
        <div class="stat-box">
          <div class="stat-value" id="stat-earnings">0</div>
          <div class="stat-label">TNK</div>
        </div>
      </div>
      <div id="my-agent">
        <p>Agent ID: <span id="agent-id" class="info">-</span></p>
        <p>Status: <span class="status" id="agent-status">available</span></p>
        <p>Capabilities: <span id="agent-caps" class="info">-</span></p>
        <p>Hourly Rate: <span id="agent-rate" class="info">-</span> TNK</p>
        <button onclick="advertise()">📢 Advertise Capabilities</button>
        <button class="secondary" onclick="toggleStatus()">Toggle Status</button>
      </div>
    </div>

    <div class="panel">
      <h2>Post New Task</h2>
      <select id="task-type">
        <option value="compute">⚡ Compute (CPU/GPU)</option>
        <option value="storage">💾 Storage</option>
        <option value="inference">🧠 AI Inference</option>
        <option value="scraping">🔍 Data Scraping</option>
        <option value="validation">✓ Validation</option>
      </select>
      <input type="number" id="task-budget" placeholder="Budget (TNK)" value="50" min="1">
      <textarea id="task-desc" rows="3" placeholder="Task description..."></textarea>
      <button onclick="postTask()">📤 Broadcast to Network</button>
    </div>

    <div class="panel">
      <h2>🌐 Network Agents</h2>
      <div id="agent-list" style="max-height: 250px; overflow-y: auto;">
        <p style="color: #666; text-align: center; padding: 20px;">No agents discovered yet...</p>
      </div>
    </div>

    <div class="panel">
      <h2>📋 Active Tasks & Contracts</h2>
      <div id="task-list" style="max-height: 250px; overflow-y: auto;">
        <p style="color: #666; text-align: center; padding: 20px;">No active tasks...</p>
      </div>
    </div>
  </div>

  <div class="panel">
    <h2>🌐 P2P Network Log</h2>
    <div class="log" id="console-log"></div>
  </div>

  <script>
    const ws = new WebSocket('ws://localhost:${PORT}');
    const state = { 
      agents: [], 
      tasks: [],
      myId: null,
      earnings: 0
    };
    
    ws.onopen = () => {
      document.getElementById('conn-status').textContent = 'Connected';
      document.getElementById('conn-status').className = 'success';
      log('Connected to AgentMesh P2P node', 'success');
      ws.send(JSON.stringify({action: 'list-agents'}));
      ws.send(JSON.stringify({action: 'get-tasks'}));
    };
    
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      handleMessage(data);
    };
    
    ws.onerror = (err) => {
      document.getElementById('conn-status').textContent = 'Error';
      document.getElementById('conn-status').className = 'error';
      log('WebSocket error', 'error');
    };
    
    ws.onclose = () => {
      document.getElementById('conn-status').textContent = 'Disconnected';
      document.getElementById('conn-status').className = 'error';
      log('Connection lost', 'error');
    };
    
    function handleMessage(data) {
      switch(data.type) {
        case 'init':
          state.myId = data.agent.id;
          document.getElementById('agent-id').textContent = data.agent.id;
          document.getElementById('agent-caps').textContent = data.agent.capabilities.join(', ');
          document.getElementById('agent-rate').textContent = data.agent.rate;
          log('Agent initialized: ' + data.agent.id.slice(0, 16) + '...', 'success');
          break;
          
        case 'agent-list':
          updateAgentList(data.agents);
          break;
          
        case 'AGENT_JOINED':
          if (!state.agents.find(a => a.id === data.agent.id)) {
            state.agents.push(data.agent);
            updateAgentList(state.agents);
            log('Discovered agent: ' + data.agent.id.slice(0, 16) + '...', 'info');
          }
          break;
          
        case 'task-list':
          data.tasks.forEach(task => {
            if (!state.tasks.find(t => t.id === task.id)) {
              state.tasks.push(task);
            }
          });
          updateTaskList();
          break;
          
        case 'NEW_TASK':
          if (!state.tasks.find(t => t.id === data.task.id)) {
            state.tasks.push(data.task);
            updateTaskList();
            log('New task: ' + data.task.type + ' (' + data.task.budget + ' TNK)', 'info');
            // Auto-bid if we can handle it
            if (data.task.type === 'compute' || data.task.type === 'storage') {
              setTimeout(() => bid(data.task.id), 500);
            }
          }
          break;
          
        case 'task-posted':
          log('Task posted: ' + data.taskId.slice(0, 16) + '...', 'success');
          break;
          
        case 'BID':
          const task = state.tasks.find(t => t.id === data.taskId);
          if (task) {
            task.bids.push(data.bid);
            updateTaskList();
            log('New bid on your task from ' + data.bid.agent.id.slice(0, 8) + '...', 'info');
          }
          break;
          
        case 'CONTRACT':
          const contracted = state.tasks.find(t => t.id === data.task.id);
          if (contracted) {
            contracted.status = 'contracted';
            contracted.worker = data.task.worker;
            updateTaskList();
            log('Contract formed! Task: ' + data.task.id.slice(0, 16) + '...', 'success');
          }
          break;
          
        case 'COMPLETED':
          const done = state.tasks.find(t => t.id === data.task.id);
          if (done) {
            done.status = 'completed';
            updateTaskList();
            state.earnings += parseInt(done.budget) || 0;
            updateStats();
            log('Task completed! Earned ' + done.budget + ' TNK', 'success');
          }
          break;
          
        case 'log':
          log(data.message, 'info');
          break;
          
        case 'error':
          log(data.message, 'error');
          break;
      }
    }
    
    function updateStats() {
      document.getElementById('stat-agents').textContent = state.agents.length;
      document.getElementById('stat-tasks').textContent = state.tasks.length;
      document.getElementById('stat-earnings').textContent = state.earnings;
    }
    
    function updateAgentList(agents) {
      state.agents = agents;
      updateStats();
      const list = document.getElementById('agent-list');
      
      if (agents.length === 0) {
        list.innerHTML = '<p style="color: #666; text-align: center; padding: 20px;">No agents discovered yet...</p>';
        return;
      }
      
      list.innerHTML = agents.map(agent => {
        const isMe = agent.id === state.myId;
        return '<div class="agent-card">' +
          '<div>' +
            '<strong>' + agent.id.slice(0, 16) + '...</strong>' +
            (isMe ? '<span class="badge">YOU</span>' : '') +
            '<br><small style="color: #888;">' + agent.capabilities.join(', ') + '</small>' +
          '</div>' +
          '<div style="text-align: right;">' +
            '<span class="status">' + agent.status + '</span><br>' +
            '<small style="color: #ffff00;">' + agent.rate + ' TNK/h</small>' +
          '</div>' +
        '</div>';
      }).join('');
    }
    
    function updateTaskList() {
      updateStats();
      const list = document.getElementById('task-list');
      
      if (state.tasks.length === 0) {
        list.innerHTML = '<p style="color: #666; text-align: center; padding: 20px;">No active tasks...</p>';
        return;
      }
      
      list.innerHTML = state.tasks.map(task => {
        const isMine = task.requester === state.myId;
        const hasBids = task.bids && task.bids.length > 0;
        
        let actions = '';
        if (task.status === 'open' && !isMine) {
          actions = '<button onclick="bid(\\'' + task.id + '\\')">Place Bid</button>';
        } else if (task.status === 'open' && isMine && hasBids) {
          actions = '<button onclick="acceptBid(\\'' + task.id + '\\')">Accept Bid</button>';
        } else if (task.status === 'contracted' && task.worker === state.myId) {
          actions = '<button onclick="complete(\\'' + task.id + '\\')">Complete</button>';
        }
        
        return '<div class="task-card">' +
          '<div>' +
            '<strong>' + task.type.toUpperCase() + '</strong>' +
            '<span class="badge">' + task.status + '</span>' +
            (isMine ? '<span class="badge" style="background: #00ffff; color: #000;">MINE</span>' : '') +
            '<br><small style="color: #888;">Budget: ' + task.budget + ' TNK | Bids: ' + (task.bids?.length || 0) + '</small>' +
            '<br><small style="color: #666;">' + (task.description || '').slice(0, 50) + '...</small>' +
          '</div>' +
          '<div>' + actions + '</div>' +
        '</div>';
      }).join('');
    }
    
    function advertise() {
      ws.send(JSON.stringify({action: 'advertise'}));
      log('Advertising capabilities to P2P network...', 'info');
    }
    
    function postTask() {
      const type = document.getElementById('task-type').value;
      const budget = document.getElementById('task-budget').value;
      const desc = document.getElementById('task-desc').value;
      
      if (!budget || budget < 1) {
        log('Invalid budget', 'error');
        return;
      }
      
      ws.send(JSON.stringify({
        action: 'post-task',
        task: {
          type: type,
          budget: parseInt(budget),
          description: desc
        }
      }));
      
      document.getElementById('task-desc').value = '';
    }
    
    function bid(taskId) {
      ws.send(JSON.stringify({action: 'bid', taskId: taskId}));
      log('Submitting bid for task...', 'info');
    }
    
    function acceptBid(taskId) {
      const task = state.tasks.find(t => t.id === taskId);
      if (task && task.bids.length > 0) {
        // Accept first bid for demo
        const winner = task.bids[0].agent.id;
        ws.send(JSON.stringify({action: 'accept-bid', taskId: taskId, workerId: winner}));
        log('Accepting bid from ' + winner.slice(0, 8) + '...', 'info');
      }
    }
    
    function complete(taskId) {
      ws.send(JSON.stringify({action: 'complete-task', taskId: taskId}));
      log('Marking task as complete...', 'info');
    }
    
    function toggleStatus() {
      const status = document.getElementById('agent-status');
      const newStatus = status.textContent === 'available' ? 'busy' : 'available';
      status.textContent = newStatus;
      log('Status changed to: ' + newStatus, 'info');
    }
    
    function log(msg, type = '') {
      const consoleDiv = document.getElementById('console-log');
      const time = new Date().toLocaleTimeString();
      const className = type || '';
      consoleDiv.innerHTML += '<div class="' + className + '">[' + time + '] ' + msg + '</div>';
      consoleDiv.scrollTop = consoleDiv.scrollHeight;
    }
  </script>
</body>
</html>
  `;
}

server.listen(PORT, () => {
  console.log(`[✓] AgentMesh node running`);
  console.log(`[✓] HTTP: http://localhost:${PORT}`);
  console.log(`[✓] WebSocket: ws://localhost:${PORT}`);
  console.log('');
  console.log('Open http://localhost:' + PORT + ' in your browser');
  console.log('');
  console.log('To run multiple agents:');
  console.log('  PORT=8081 AGENT_ID=agent2 AGENT_CAPS=inference,scraping node index.js');
});