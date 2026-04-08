require("dotenv").config();
const fs = require("fs");
const { 
  Client, 
  GatewayIntentBits, 
  EmbedBuilder, 
  ActionRowBuilder, 
  ButtonBuilder, 
  ButtonStyle 
} = require("discord.js");
const { Colors } = require("discord.js");

// ================= LOAD DATA =================
let userData = {};

if (fs.existsSync("data.json")) {
  try {
    const raw = fs.readFileSync("data.json");
    userData = raw.length ? JSON.parse(raw) : {};
  } catch (err) {
    console.log("❌ Corrupted data.json, resetting...");
    userData = {};
  }
}
function saveData() {
  fs.writeFileSync("data.json", JSON.stringify(userData, null, 2));
}
// ================= CLIENT =================
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ],
});
const pickaxes = {
  wooden: { name: "Wooden Pickaxe", price: 1000, oreBonus: 0, paradoxChance: 0 },
  stone: { name: "Stone Pickaxe", price: 5000, oreBonus: 1, paradoxChance: 0.5 },
  golden: { name: "Golden Pickaxe", price: 10000, oreBonus: 2, paradoxChance: 1 },
  diamond: { name: "Diamond Pickaxe", price: 20000, oreBonus: 3, paradoxChance: 2 },
  netherite: { name: "Netherite Pickaxe", price: 25000, oreBonus: 5, paradoxChance: 3 },
};
// ================= ACTIVE FIGHTS =================
const activeFights = {};

// ================= CREATE USER =================
function createUser(id) {
  if (!userData[id]) {
    userData[id] = {
      coal: 0,
      emerald: 0,
      diamond: 0,
      ruby: 0,
      paradox: 0,
      coins: 0,
      sword: "None",
      shield: "None",
      enchant: "None",
      enchantedOre: null
    };
    saveData();
  }
}

// ================= READY =================
client.on("clientready", () => {
  console.log(`✅ Logged in as ${client.user.tag}`);
});
const prefix = "!";
// ================= MESSAGE HANDLER =================
client.on("messageCreate", async (message) => {
  if (message.author.bot) return;

  const prefix = "!";
  if (!message.content.startsWith(prefix)) return;

  const args = message.content.slice(prefix.length).trim().split(/ +/);
  const command = args.shift().toLowerCase();

  const userId = message.author.id;
  createUser(userId);
  const data = userData[userId];


  // ================= MINE =================
if (message.content === "!mine") {
  // Ensure user data exists
  if (!userData[message.author.id]) userData[message.author.id] = {
    coal: 0,
    emerald: 0,
    diamond: 0,
    ruby: 0,
    paradox: 0,
    coins: 0,
    pickaxe: null
  };
  const data = userData[message.author.id];

  // --- Existing mining logic ---
  let chance = Math.random() * 100;
  let result = "❌ You found nothing...";

  if (chance < 40) {
    data.coal++;
    result = "⛏️ You mined COAL!";
  } else if (chance < 50) {
    data.emerald++;
    result = "💚 You mined EMERALD!";
  } else if (chance < 55) {
    data.diamond++;
    result = "💎 You mined DIAMOND!";
  } else if (chance < 56) {
    data.ruby++;
    result = "🔴 You mined RUBY!";
  } else if (chance < 56.1) {
    data.paradox++;
    result = "✨ YOU FOUND PARADOX!!!";
  }

  const coinsEarned = Math.floor(Math.random() * 20) + 5;
  data.coins += coinsEarned;

  // --- PICKAXE BONUS LOGIC ---
  let pickKey = Object.keys(pickaxes).find(k => pickaxes[k].name === data.pickaxe);
  if (pickKey) {
    // Add extra ores according to pickaxe
    const bonusOres = pickaxes[pickKey].oreBonus;
    for (let i = 0; i < bonusOres; i++) {
      // Randomly pick an ore to add (excluding paradox)
      const ores = ["coal", "emerald", "diamond", "ruby"];
      const randOre = ores[Math.floor(Math.random() * ores.length)];
      data[randOre]++;
    }

    // Tiny chance to find extra paradox per ore mined (rare)
    const totalOres = 1 + bonusOres; // 1 is the main mined ore
    for (let i = 0; i < totalOres; i++) {
      if (Math.random() * 100 < pickaxes[pickKey].paradoxChance) {
        data.paradox++;
      }
    }
  }

  saveData();

  return message.channel.send({
  embeds: [
    new EmbedBuilder()
      .setTitle("⛏️ Mining Result")
      .setDescription(`${result}\n💰 +${coinsEarned} coins`)
      .setColor(Colors.Blue),
  ],
});
}
  // ================= PICKAXE SHOP =================
if (command === "pickaxes") {
  // Show available pickaxes
  const embed = new EmbedBuilder()
    .setTitle("🛒 Pickaxe Shop")
    .setColor(Colors.Gold)
    .setDescription(
      Object.keys(pickaxes)
        .map((key, i) => {
          const p = pickaxes[key];
          return `**${i + 1}. ${p.name}** - ${p.price.toLocaleString()} coins`;
        })
        .join("\n") +
        `\n\nUse \`!buypickaxe <pickaxe>\` to purchase.`
    );
  return message.channel.send({ embeds: [embed] });
}

// ================= BUY PICKAXE =================
if (command === "buypickaxe") {
  const item = args[0]?.toLowerCase();
  if (!item || !pickaxes[item]) return message.reply("❌ Pickaxe doesn't exist!");

  const user = userData[message.author.id];
  const pick = pickaxes[item];

  if (user.coins < pick.price) return message.reply("❌ Not enough coins!");

  user.coins -= pick.price;
  user.pickaxe = pick.name;

  saveData();
  return message.channel.send(`✅ You bought **${pick.name}**! Your mining is now stronger.`);
}
  // ================= COINS =================
  if (message.content === "!coins") {
    return message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle("💰 Your Coins")
          .setDescription(`You have **${data.coins} coins**`)
          .setColor(Colors.Yellow),
      ],
    });
  }

  // ================= SPIN =================
  if (message.content === "!spin") {
    if (data.coins < 50) return message.reply("❌ Need 50 coins");

    data.coins -= 50;
    const rewards = [0, 25, 50, 100, 200, 500];
    const reward = rewards[Math.floor(Math.random() * rewards.length)];
    data.coins += reward;

    saveData();

    return message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle("🎰 Spin")
          .setDescription(`You got 💰 ${reward} coins`)
          .setColor(Colors.Gold),
      ],
    });
  }

  // ================= TRADE =================
  if (message.content.startsWith("!trade")) {
    const user = message.mentions.users.first();
    const amount = parseInt(message.content.split(" ")[2]);

    if (!user) return message.reply("❌ Mention user");
    if (!amount || amount <= 0) return message.reply("❌ Invalid amount");
    if (data.coins < amount) return message.reply("❌ Not enough coins");

    createUser(user.id);

    data.coins -= amount;
    userData[user.id].coins += amount;

    saveData();

    return message.channel.send(`💸 Sent ${amount} coins to ${user.username}`);
  }

  // ================= ENCHANT =================
  if (message.content.startsWith("!enchant")) {
    const ore = message.content.split(" ")[1]?.toLowerCase();

    if (!ore) return message.reply("❌ Use: !enchant <ore>");

    const valid = ["coal", "emerald", "diamond", "ruby"];
    if (!valid.includes(ore)) return message.reply("❌ Invalid ore");

    if (data[ore] < 10) return message.reply(`❌ Need 10 ${ore}`);
    if (data.coins < 50) return message.reply("❌ Need 50 coins");

    data[ore] -= 10;
    data.coins -= 50;

    const success = Math.random() < 0.6;

    if (!success) {
      saveData();
      return message.reply("💥 Enchant FAILED!");
    }

    data.enchantedOre = ore;

    saveData();

    return message.reply(`✨ SUCCESS! Enchanted ${ore}\nUse: !apply ${ore} sword/shield`);
  }

  // ================= APPLY =================
  if (message.content.startsWith("!apply")) {
    const args = message.content.split(" ");
    const ore = args[1]?.toLowerCase();
    const target = args[2]?.toLowerCase();

    if (!ore || !target) {
      return message.reply("❌ Use: !apply <ore> sword/shield");
    }

    if (!data.enchantedOre || data.enchantedOre !== ore) {
      return message.reply("❌ No enchanted ore");
    }

    if (target === "sword") {
      if (data.sword === "None") return message.reply("❌ No sword");
      data.enchant = `${ore.toUpperCase()} (Sword)`;
    } else if (target === "shield") {
      if (data.shield === "None") return message.reply("❌ No shield");
      data.enchant = `${ore.toUpperCase()} (Shield)`;
    } else {
      return message.reply("❌ Choose sword or shield");
    }

    data.enchantedOre = null;

    saveData();

    return message.reply(`⚡ Applied ${ore} enchant to ${target}`);
  }

  // ================= SHOP =================
  if (message.content === "!shop") {
    return message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle("🛒 Shop")
          .setDescription(
`⚔️ SWORDS
Dragonslicer - 100 coins
Soul Drinker - 500 coins
Wind Splitter - 1200 coins
Dragon Devil - 2000 coins
Divinity Edge - 2500 coins

🛡️ SHIELDS
Scale Guard - 100 coins
Aegis Of Souls - 500 coins
Wave Breaker - 1200 coins
Dragon Soul - 2000 coins
Asgardian Aegis - 2500 coins

Use: !buy <name>`
          )
          .setColor(Colors.Gold),
      ],
    });
  }

  // ================= BUY =================
  if (message.content.startsWith("!buy")) {
    const item = message.content.slice(5).toLowerCase();

    const shop = {
      "dragonslicer": { cost: 100, type: "sword", name: "Dragonslicer" },
      "soul drinker": { cost: 500, type: "sword", name: "Soul Drinker" },
      "wind splitter": { cost: 1200, type: "sword", name: "Wind Splitter" },
      "dragon devil": { cost: 2000, type: "sword", name: "Dragon Devil" },
      "divinity edge": { cost: 2500, type: "sword", name: "Divinity Edge" },

      "scale guard": { cost: 100, type: "shield", name: "Scale Guard" },
      "aegis of souls": { cost: 500, type: "shield", name: "Aegis Of Souls" },
      "wave breaker": { cost: 1200, type: "shield", name: "Wave Breaker" },
      "dragon soul": { cost: 2000, type: "shield", name: "Dragon Soul" },
      "asgardian aegis": { cost: 2500, type: "shield", name: "Asgardian Aegis" }
    };

    if (!shop[item]) return message.reply("❌ Item not found");

    const selected = shop[item];
    if (data.coins < selected.cost) return message.reply("❌ Not enough coins");

    data.coins -= selected.cost;

    if (selected.type === "sword") data.sword = selected.name;
    else data.shield = selected.name;

    saveData();

    return message.reply(`✅ Bought ${selected.name}`);
  }

  // ================= ORECOUNT =================
  if (message.content === "!orecount") {
    return message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle(`${message.author.username}'s Stats`)
          .setDescription(
`💰 Coins: ${data.coins}

⛏️ ORES:
Coal: ${data.coal}
Emerald: ${data.emerald}
Diamond: ${data.diamond}
Ruby: ${data.ruby}
PARADOX: ${data.paradox}

✨ Enchanted Ore: ${data.enchantedOre || "None"}

⚔️ Sword: ${data.sword}
🛡️ Shield: ${data.shield}
✨ Applied Enchant: ${data.enchant}`
          )
          .setColor(Colors.Green),
      ],
    });
  }

  // ================= SELL =================
  if (message.content.startsWith("!sell")) {
    const ore = message.content.split(" ")[1]?.toLowerCase();

    if (!ore) return message.reply("❌ Use: !sell <ore>");

    const prices = {
      coal: 250,
      emerald: 500,
      diamond: 800,
      ruby: 1000,
      paradox: 5000
    };

    if (!prices[ore]) return message.reply("❌ Invalid ore");

    if (data.enchantedOre !== ore) {
      return message.reply(`❌ Your ${ore} is not enchanted`);
    }

    if (data[ore] <= 0) return message.reply(`❌ You have no ${ore}`);

    const amount = data[ore];
    const total = amount * prices[ore];

    data[ore] = 0;
    data.coins += total;

    data.enchantedOre = null;

    saveData();

    return message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle("💰 Sold Enchanted Ore")
          .setDescription(`Sold **${amount} enchanted ${ore}** for 💰 **${total} coins**`)
          .setColor(Colors.Gold),
      ],
    });
  }

  // ================= USERINFO =================
  if (message.content === "!userinfo") {
    return message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle("👤 User Info")
          .setDescription(`${message.author.tag}\nID: ${message.author.id}`)
          .setThumbnail(message.author.displayAvatarURL())
          .setColor(Colors.Gold),
      ],
    });
  }

  // ================= SERVERINFO =================
  if (message.content === "!serverinfo") {
    return message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle("🌐 Server Info")
          .setDescription(`Name: ${message.guild.name}\nMembers: ${message.guild.memberCount}`)
          .setColor(Colors.Gold),
      ],
    });
  }

  // ================= HELP =================
  if (message.content === "!help") {
    return message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle("📜 Commands")
          .setDescription(`
⛏️ !mine
💰 !coins
🎰 !spin
📊 !orecount
🛒 !shop
🛍️ !buy <item>

🪓 !pickaxes
🛠️ !buypickaxe <pickaxe name>

✨ !enchant <ore>
⚡ !apply <ore> sword/shield
💸 !trade @user <amount>
💰 !sell <ore>

🏆 !leaderboard / !lb
⚔️ !fight @user
👤 !userinfo
🌐 !serverinfo
`)
        ],
    });
}
  // ================= FIGHT =================
if (message.content.startsWith("!fight")) {
  const opponent = message.mentions.users.first();
  if (!opponent) return message.reply("❌ Mention a user");

  createUser(message.author.id);
  createUser(opponent.id);

  const p1 = userData[message.author.id];
  const p2 = userData[opponent.id];

  const swordPower = {
    "None": 5,
    "Dragonslicer": 10,
    "Soul Drinker": 20,
    "Wind Splitter": 30,
    "Dragon Devil": 40,
    "Divinity Edge": 50
  };

  const shieldHP = {
    "None": 0,
    "Scale Guard": 20,
    "Aegis Of Souls": 40,
    "Wave Breaker": 60,
    "Dragon Soul": 80,
    "Asgardian Aegis": 100
  };

  let p1HP = 100 + (shieldHP[p1.shield] || 0);
  let p2HP = 100 + (shieldHP[p2.shield] || 0);

  let log = "";

  while (p1HP > 0 && p2HP > 0) {
    let p1Damage = Math.floor(Math.random() * (swordPower[p1.sword] || 5)) + 5;
    let p2Damage = Math.floor(Math.random() * (swordPower[p2.sword] || 5)) + 5;

    // ✨ Enchant bonus
    if (p1.enchant !== "None" && Math.random() < 0.3) {
      p1Damage += 15;
      log += `✨ ${message.author.username} bonus damage!\n`;
    }

    if (p2.enchant !== "None" && Math.random() < 0.3) {
      p2Damage += 15;
      log += `✨ ${opponent.username} bonus damage!\n`;
    }

    p2HP -= p1Damage;
    p1HP -= p2Damage;

    log += `⚔️ ${message.author.username}: ${p1Damage}\n`;
    log += `⚔️ ${opponent.username}: ${p2Damage}\n\n`;
  }

  const winner = p1HP > 0 ? message.author : opponent;

  return message.channel.send({
    embeds: [
      new EmbedBuilder()
        .setTitle("⚔️ Battle Result")
        .setDescription(`${log}🏆 Winner: ${winner}`)
        .setColor(Colors.Purple)
    ],
  });
}

  // ================= LEADERBOARD =================
  if (message.content === "!leaderboard" || message.content === "!lb") {
    const users = Object.entries(userData);
    const sorted = users.sort((a, b) => b[1].coins - a[1].coins);
    const top = sorted.slice(0, 10);

    let desc = "";
    top.forEach((user, index) => {
      desc += `#${index + 1} <@${user[0]}> - 💰 ${user[1].coins} coins\n`;
    });

    if (!desc) desc = "No players yet.";

    return message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle("🏆 Coin Leaderboard")
          .setDescription(desc)
          .setColor(Colors.Gold),
      ],
    });
  }

  });

// ================= BUTTON HANDLER =================
client.on("interactionCreate", async (interaction) => {
  if (!interaction.isButton()) return;

  const id = interaction.customId.split("_");

  if (id[1] === "decline") {
    return interaction.update({
      content: `${interaction.user} rejected the fight.`,
      embeds: [],
      components: []
    });
  }

  if (id[1] === "accept") {
    const challenger = id[2];
    activeFights[challenger] = { choices: {} };

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`power_fire_${challenger}`).setLabel("Fire 🔥").setStyle(ButtonStyle.Danger),
      new ButtonBuilder().setCustomId(`power_ice_${challenger}`).setLabel("Ice ❄️").setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId(`power_shock_${challenger}`).setLabel("Shock ⚡").setStyle(ButtonStyle.Success)
    );

    return interaction.update({
      embeds: [new EmbedBuilder().setTitle("⚡ Choose Power").setColor(Colors.Blue)],
      components: [row]
    });
  }

  if (id[0] === "power") {
    const challenger = id[2];
    const fight = activeFights[challenger];

    fight.choices[interaction.user.id] = id[1];

    if (Object.keys(fight.choices).length === 2) {
      const users = Object.keys(fight.choices);
      const p1 = users[0];
      const p2 = users[1];

      const dmg1 = Math.floor(Math.random()*30);
      const dmg2 = Math.floor(Math.random()*30);

      const winner = dmg1 > dmg2 ? `<@${p1}>` : `<@${p2}>`;

      delete activeFights[challenger];

      return interaction.channel.send({
        embeds: [
          new EmbedBuilder()
                  ]
      });
    }

    return interaction.reply({ content: "Power selected!", ephemeral: true });
  }
});

// ================= LOGIN =================
client.login(process.env.TOKEN);
const express = require("express");
const app = express();

app.get("/", (req, res) => {
  res.send("Bot is running!");
});

app.listen(3000, () => {
  console.log("Server is running");
});