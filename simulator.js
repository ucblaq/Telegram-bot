import { request } from 'undici';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';

// Replace with your Pump.fun API URL and token
const PUMP_FUN_API_URL = 'https://api.pump.fun/launches';
const PUMP_FUN_TOKEN = 'your-pump-fun-token';

// Replace with your Solana RPC URL
const SOLANA_RPC_URL = 'https://api.mainnet-beta.solana.com';

// Generate random wallet addresses for 9 wallets
function generateRandomWallets(count) {
  const wallets = [];
  for (let i = 0; i < count; i++) {
    const wallet = {
      name: `Wallet-${i + 1}`,
      sol: 10,
      tokens: 0,
      spent: 0,
      received: 0,
      pnl: 0,
    };
    wallets.push(wallet);
  }
  return wallets;
}

function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

function randomInt(min, max) {
  return Math.floor(randomBetween(min, max + 1));
}

function transactionId() {
  return crypto.randomBytes(12).toString('hex');
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function runSimulation({
  walletCount = 9,
  dumpWindowSeconds = 10,
  onEvent = async () => {}
}) {
  const wallets = generateRandomWallets(walletCount);

  const events = [];
  const startedAt = Date.now();

  function elapsedMs() {
    return Date.now() - startedAt;
  }

  async function record(event) {
    const fullEvent = {
      id: transactionId(),
      timestamp: new Date().toISOString(),
      elapsedMs: elapsedMs(),
      ...event
    };

    events.push(fullEvent);
    await onEvent(fullEvent);
  }

  // Launch a real token on Pump.fun
  const launchResponse = await request(
    `${PUMP_FUN_API_URL}/launch`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${PUMP_FUN_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        name: 'SimToken',
        symbol: 'SIM',
        description: 'Simulated token for testing',
        image: 'https://example.com/simtoken.png',
        launch: true
      })
    }
  );

  const launchData = await launchResponse.json();
  const tokenAddress = launchData.tokenAddress;

  // Simulated bundled buy phase
  for (const wallet of wallets) {
    const amount = randomBetween(0.05, 0.25);

    wallet.sol -= amount;
    wallet.spent += amount;

    const tokenAmount = amount * randomBetween(900, 1100);
    wallet.tokens += tokenAmount;

    await record({
      type: 'buy',
      wallet: wallet.name,
      amount,
      tokens: tokenAmount,
      simulated: true
    });

    await sleep(100);
  }

  // Simulated dump phase
  const dumpWindowMs = dumpWindowSeconds * 1000;

  const dumpPromises = wallets.map(async (wallet) => {
    const delay = randomInt(250, Math.max(250, dumpWindowMs - 250));
    await sleep(delay);

    const percent = randomInt(70, 100);
    const tokensSold = wallet.tokens * (percent / 100);

    const simulatedSellPrice = randomBetween(0.00008, 0.00014);
    const proceeds = tokensSold * simulatedSellPrice;

    wallet.tokens -= tokensSold;
    wallet.sol += proceeds;
    wallet.received += proceeds;
    wallet.pnl = wallet.received - wallet.spent;

    await record({
      type: 'dump',
      wallet: wallet.name,
      percent,
      tokensSold,
      proceeds,
      simulated: true
    });
  });

  await Promise.all(dumpPromises);

  const totalPnl = wallets.reduce(
    (total, wallet) => total + wallet.pnl,
    0
  );

  const output = {
    simulation: true,
    blockchainTransactions: 0,
    wallets,
    events,
    summary: {
      wallets: walletCount,
      buyCount: events.filter((event) => event.type === 'buy').length,
      dumpCount: events.filter((event) => event.type === 'dump').length,
      dumpWindowSeconds,
      totalPnl
    }
  };

  await fs.writeFile(
    'simulation-dump.json',
    JSON.stringify(output, null, 2),
    'utf8'
  );

  return {
    wallets: walletCount,
    buyCount: events.filter((event) => event.type === 'buy').length,
    dumpCount: events.filter((event) => event.type === 'dump').length,
    dumpWindowSeconds,
    totalPnl
  };
}

// Helper to get inputs from user
async function getInputs(ctx) {
  let amount = 0;
  let walletCount = 9;

  while (true) {
    const msg = await ctx.reply('Enter the amount to bundle (e.g., 1.0):');
    const response = await ctx.wait();
    const input = response.text;

    if (input.includes('wallets')) {
      const wallets = input.split(' ')[0];
      walletCount = parseInt(wallets);
      if (walletCount >= 1 && walletCount <= 9) {
        break;
      }
    } else {
      amount = parseFloat(input);
      if (!isNaN(amount)) {
        break;
      }
    }
  }

  return { amount, walletCount };
}