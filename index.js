const { Telegraf } = require('telegraf');
const fs = require('fs');

// توكن البوت الخاص بك
const TOKEN = '8729695239:AAGpwZx76jFPIpyRT6_tPCMx-8W_355OW98';
const bot = new Telegraf(TOKEN);

// اسم ملف قاعدة البيانات
const DB_PATH = './points_db.json';

// تحميل البيانات أو إنشاؤها
let db = { users: {}, teams: {} };
if (fs.existsSync(DB_PATH)) {
    db = JSON.parse(fs.readFileSync(DB_PATH));
}

// دالة حفظ البيانات
const saveDB = () => fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));

// --- [ 1 ] أوامر الأفراد (P+ , P- , sp , rp) ---

// إضافة نقاط: /p+5
bot.hears(/^\/p\+(\d+)$/i, (ctx) => {
    const points = parseInt(ctx.match[1]);
    const target = ctx.message.reply_to_message ? ctx.message.reply_to_message.from : ctx.from;
    const uid = target.id;

    if (!db.users[uid]) db.users[uid] = { name: target.first_name, points: 0 };
    db.users[uid].points += points;
    saveDB();
    ctx.reply(`✅ ${db.users[uid].name} (${db.users[uid].points})`);
});

// خصم نقاط: /p-3
bot.hears(/^\/p\-(\d+)$/i, (ctx) => {
    const points = parseInt(ctx.match[1]);
    const target = ctx.message.reply_to_message ? ctx.message.reply_to_message.from : ctx.from;
    const uid = target.id;

    if (!db.users[uid]) db.users[uid] = { name: target.first_name, points: 0 };
    db.users[uid].points -= points;
    saveDB();
    ctx.reply(`⚠️ ${db.users[uid].name} (${db.users[uid].points})`);
});

// توب الأفراد: /sp
bot.command('sp', (ctx) => {
    const sorted = Object.values(db.users).sort((a, b) => b.points - a.points);
    if (!sorted.length) return ctx.reply("لا توجد نقاط مسجلة للأفراد.");
    
    const medals = ['🥇', '🥈', '🥉'];
    let msg = "🏆 التوب للنقاط:\n\n";
    sorted.forEach((u, i) => {
        let rank = i < 3 ? medals[i] : `${i + 1} -`;
        msg += `${rank} ${u.name} ${u.points}\n`;
    });
    ctx.reply(msg);
});

// تصفير فرد: /rp (بالرد على رسالته)
bot.command('rp', (ctx) => {
    if (ctx.message.reply_to_message) {
        const uid = ctx.message.reply_to_message.from.id;
        if (db.users[uid]) {
            db.users[uid].points = 0;
            saveDB();
            ctx.reply(`🧹 تم تصفير نقاط ${db.users[uid].name}`);
        }
    } else {
        ctx.reply("رد على رسالة الشخص لتصفير نقاطه.");
    }
});

// --- [ 2 ] أوامر الفرق (makeTeam, team+, team-, teamReset, Spteam) ---

// إنشاء فريق: /makeTeam الشرسون
bot.hears(/^\/makeTeam (.+)/i, (ctx) => {
    const teamName = ctx.match[1].trim();
    db.teams[teamName] = 0;
    saveDB();
    ctx.reply(`✅ تم إنشاء فريق ${teamName} وتسجيله في النظام`);
});

// إضافة نقاط لفريق: /team+5 الشرسون
bot.hears(/^\/team\+(\d+)\s+(.+)$/i, (ctx) => {
    const points = parseInt(ctx.match[1]);
    const teamName = ctx.match[2].trim();

    if (db.teams[teamName] === undefined) return ctx.reply("الفريق غير موجود!");
    db.teams[teamName] += points;
    saveDB();
    ctx.reply(`✅ ${teamName} (${db.teams[teamName]})`);
});

// خصم نقاط من فريق: /team-3 الشرسون
bot.hears(/^\/team\-(\d+)\s+(.+)$/i, (ctx) => {
    const points = parseInt(ctx.match[1]);
    const teamName = ctx.match[2].trim();

    if (db.teams[teamName] === undefined) return ctx.reply("الفريق غير موجود!");
    db.teams[teamName] -= points;
    saveDB();
    ctx.reply(`⚠️ ${teamName} (${db.teams[teamName]})`);
});

// تصفير فريق معين: /teamReset الشرسون
bot.hears(/^\/teamReset (.+)/i, (ctx) => {
    const teamName = ctx.match[1].trim();
    if (db.teams[teamName] !== undefined) {
        db.teams[teamName] = 0;
        saveDB();
        ctx.reply(`🧹 تم تصفير نقاط فريق ${teamName}`);
    } else {
        ctx.reply("الفريق غير موجود.");
    }
});

// توب الفرق: /Spteam
bot.command('Spteam', (ctx) => {
    const sorted = Object.entries(db.teams).sort((a, b) => b[1] - a[1]);
    if (!sorted.length) return ctx.reply("لا توجد فرق مسجلة.");
    
    const medals = ['🥇', '🥈', '🥉'];
    let msg = "🏆 توب الفرق:\n\n";
    sorted.forEach(([name, pts], i) => {
        let rank = i < 3 ? medals[i] : `${i + 1} -`;
        msg += `${rank} ${name} ${pts}\n`;
    });
    ctx.reply(msg);
});

// تصفير الكل: /resetAll
bot.command('resetAll', (ctx) => {
    db = { users: {}, teams: {} };
    saveDB();
    ctx.reply("♻️ تم إعادة ضبط جميع النقاط والفرق بنجاح!");
});

// تشغيل البوت
bot.launch().then(() => console.log("The Bride Bot is Active! 🚀"));

// إغلاق آمن
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));