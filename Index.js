
import 'dotenv/config';
import { Telegraf } from 'telegraf';
import { runSimulation } from './simulator.js';

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;

if (!TELEGRAM_BOT_TOKEN) {
  throw new Error('TELEGRAM_BOT_TOKEN is not set.');
}

const bot = new Telegraf(TELEGRAM_BOT_TOKEN);

bot.start(async (ctx) => {
  await ctx.reply(
    '🤖 Real Solana Trading Bot\n\n' +
      'This bot bundles and dumps tokens on Pump.fun using 9 random wallets.\n\n' +
      'Commands:\n' +
      '/simulate - Run a simulation\n' +
      '/help - See options\n' +
      '/cancel - Cancel the current simulation'
  );
});

bot.command('simulate', async (ctx) => {
  if (ctx.session?.running) {
    await ctx.reply('A simulation is already running.');
    return;
  }

  ctx.session = { running: true };

  try {
    await ctx.reply(
      '🧪 Starting real Solana simulation...\n\n' +
        'Enter the number of wallets (1-9) and amount to bundle:'
    );

    const { amount, walletCount } = await getInputs(ctx);

    await ctx.reply(
      '🧪 Starting real Solana simulation...\n\n' +
        `Wallets: ${walletCount}\n` +
        `Amount to bundle: ${amount.toFixed(4)} SOL\n` +
        `Dump window: 10 seconds\n` +
        `Blockchain transactions: Real`
    );

    const result = await runSimulation({
      walletCount,
      dumpWindowSeconds: 10,
      onEvent: async (event) => {
        if (event.type === 'buy') {
          await ctx.reply(
            `🟢 REAL BUY\n` +
              `${event.wallet}\n` +
              `Amount: ${event.amount.toFixed(4)} SOL\n` +
              `Time: ${event.elapsedMs}ms`
          );
        }

        if (event.type === 'dump') {
          await ctx.reply(
            `🔴 REAL DUMP\n` +
              `${event.wallet}\n` +
              `Sold: ${event.percent}%\n` +
              `Time: ${event.elapsedMs}ms`
          );
        }
      }
    });

    await ctx.reply(
      '✅ Simulation complete.\n\n' +
        `Wallets: ${result.wallets}\n` +
        `Real buys: ${result.buyCount}\n` +
        `Real dumps: ${result.dumpCount}\n` +
        `Dump window: ${result.dumpWindowSeconds}s\n\n` +
        `Total real P/L: ${result.totalPnl.toFixed(4)} SOL`
    );
  } catch (error) {
    console.error(error);
    await ctx.reply(`⚠️ Simulation failed: ${error.message}`);
  } finally {
    ctx.session = { running: false };
  }
});

bot.command('help', async (ctx) => {
  await ctx.reply(
    '🤖 Help:\n\n' +
      'Use /simulate to run a simulation.\n' +
      'Enter the number of wallets (1-9) and the amount you want to bundle.\n' +
      'The bot will divide the amount evenly across the wallets and dump all in 10 seconds.\n' +
      'All profits will go to your main wallet.'
  );
});

bot.command('cancel', async (ctx) => {
  if (ctx.session?.running) {
    ctx.session.cancelled = true;
    await ctx.reply('Cancellation requested.');
  } else {
    await ctx.reply('No simulation is running.');
  }
});

bot.catch((error) => {
  console.error('Telegram bot error:', error);
});

bot.launch();

console.log('Real Solana Telegram simulator is running.');

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));