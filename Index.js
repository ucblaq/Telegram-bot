require('dotenv').config();

const TelegramBot = require('telegraf').Telegraf;
const bot = new TelegramBot(process.env.TELEGRAM_BOT_TOKEN);

// Your original bot logic (keep this untouched)
bot.start((ctx) => {
  ctx.reply("Welcome to my bot! Use /connectwallet to link your Solana wallet.");
});

bot.command('connectwallet', (ctx) => {
  const walletAddress = ctx.message.text.split(' ')[1];
  ctx.reply(`✅ Wallet connected: ${walletAddress}`);
});

// 📌 Your Solana bundling and dumping logic goes here
// This is where your bot sends transactions, connects wallets, etc.
bot.command('bundle', (ctx) => {
  // Example: Bundle transaction
  ctx.reply("✅ Bundling transaction...");
  // Add your Solana bundling logic here (e.g., send SOL, connect wallet, etc.)
});

bot.command('dump', (ctx) => {
  // Example: Dump transaction
  ctx.reply("✅ Dumping transaction...");
  // Add your Solana dumping logic here
});

bot.launch();

// ✅ Add this HTTP listener for Render Web Service compatibility
const http = require('http');

http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Hello from Render!\n');
}).listen(8080, () => {
  console.log('HTTP server running on port 8080');
});
const { Connection, PublicKey, SystemProgram, Transaction, sendAndConfirmTransaction } = require('@solana/web3.js');
const bs58 = require('bs58');

// Replace with your Solana network URL (e.g., devnet)
const connection = new Connection('https://api.devnet.solana.com', 'confirmed');

// Function to check if a wallet is connected
async function checkWallet(walletAddress) {
  try {
    const balance = await connection.getBalance(new PublicKey(walletAddress));
    return balance > 0;
  } catch (err) {
    return false;
  }
}

// Command to connect wallet
bot.command('connectphantom', async (ctx) => {
  const user = ctx.from;
  const walletAddress = ctx.message.text.split(' ')[1];

  if (!walletAddress) {
    return ctx.reply("Please provide your Phantom wallet address.");
  }

  if (await checkWallet(walletAddress)) {
    ctx.reply(`✅ Phantom wallet connected: ${walletAddress}`);
  } else {
    ctx.reply(`❌ Invalid wallet address or no SOL in wallet: ${walletAddress}`);
  }
});
bot.on('text', async (ctx) => {
  const text = ctx.message.text;
  const match = text.match(/\/connectphantom\s+([a-zA-Z0-9]+)$/);
  if (match) {
    const walletAddress = match[1];
    if (await checkWallet(walletAddress)) {
      ctx.reply(`✅ Phantom wallet connected: ${walletAddress}`);
    } else {
      ctx.reply(`❌ Invalid wallet address or no SOL in wallet: ${walletAddress}`);
    }
  }
});

