const WhatnotMonitor = require('./class/whatnotMonitor.js');
const { sendLiveWebhook } = require('../utils/webhook.js');

const fs = require('fs');
const config = require('../config/config.json');

let proxies = [];
let streamers = [];
let webhooks = [];

if (fs.existsSync(__dirname + '/../config/proxies.txt')) {
    fs.readFileSync(__dirname + '/../config/proxies.txt', 'utf-8')
        .split(/\r?\n/)
        .forEach(line => {
            if (line.replace(/\s/g, '') !== '') proxies.push(line);
        });
}

fs.readFileSync(__dirname + '/../config/streamers.txt', 'utf-8')
    .split(/\r?\n/)
    .forEach(line => {
        line = line.replace(/\s/g, '');
        if (line !== '') streamers.push(line);
    });

fs.readFileSync(__dirname + '/../config/webhooks.txt', 'utf-8')
    .split(/\r?\n/)
    .forEach(line => {
        line = line.replace(/\s/g, '');
        if (line !== '') webhooks.push(line);
    });

if (!streamers.length) {
    console.error('No streamers found in config/streamers.txt');
    process.exit(1);
}

streamers.forEach(username => {
    const monitor = new WhatnotMonitor({
        username,
        proxies,
        pollInterval: config.pollIntervalMs || 30000
    });

    console.log('Monitor Started for @' + username);

    monitor.on('live', details => {
        for (let i = 0; i < webhooks.length; i++) {
            sendLiveWebhook(webhooks[i], details, config.discordPing);
        }
        console.log(`LIVE @${details.username} | ${details.streamTitle || 'Untitled Stream'}`);
    });

    monitor.on('offline', details => {
        console.log(`OFFLINE @${details.username}`);
    });
});
