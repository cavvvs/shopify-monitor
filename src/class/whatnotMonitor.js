"use strict";

const events = require('events');
const request = require('request-promise').defaults({
    simple: false,
    gzip: true,
    resolveWithFullResponse: true,
    followRedirect: true,
    timeout: 15000,
    headers: {
        "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"
    }
});

const { sleep, formatProxy } = require('../../utils/tools.js');

const LIVE_KEY_RE = /^(is)?(live|liveNow|currentlyLive|isStreaming)$/i;
const SHOW_KEY_RE = /show|stream|broadcast|live/i;

class WhatnotMonitor extends events {
    constructor(props) {
        super();
        Object.keys(props).forEach((key) => this[key] = props[key]);

        this.username = this.username.trim().replace(/^@/, '');
        this.state = {
            isLive: false,
            streamId: null
        };

        this.initMonitor();
    }

    randomProxy = () => {
        if (!Array.isArray(this.proxies) || !this.proxies.length) return undefined;
        return formatProxy(this.proxies[Math.floor(Math.random() * this.proxies.length)]);
    }

    initMonitor = async () => {
        try {
            const current = await this.fetchStatus();
            this.state.isLive = current.isLive;
            this.state.streamId = current.streamId;
            console.log(`Loaded ${this.username}: ${current.isLive ? 'LIVE' : 'OFFLINE'}`);
        } catch (error) {
            console.error(`INIT ERR @ ${this.username}: ${error.message}`);
        }

        this.monitorLoop();
    }

    monitorLoop = async () => {
        try {
            const current = await this.fetchStatus();
            const wentLive = current.isLive && (!this.state.isLive || (current.streamId && current.streamId !== this.state.streamId));
            const wentOffline = !current.isLive && this.state.isLive;

            if (wentLive) {
                this.emit('live', current);
            }

            if (wentOffline) {
                this.emit('offline', current);
            }

            this.state.isLive = current.isLive;
            this.state.streamId = current.streamId;
        } catch (error) {
            console.error(`MON ERR @ ${this.username}: ${error.message}`);
        }

        await sleep(this.pollInterval);
        this.monitorLoop();
    }

    fetchStatus = async () => {
        const response = await request.get({
            url: `https://www.whatnot.com/user/${encodeURIComponent(this.username)}`,
            proxy: this.randomProxy()
        });

        if (response.statusCode >= 400) {
            throw new Error(`HTTP ${response.statusCode}`);
        }

        const html = response.body;
        const status = parseWhatnotProfileHtml(html, this.username);
        return status;
    }
}

function parseWhatnotProfileHtml(html, username) {
    const nextDataMatch = html.match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/i);

    if (!nextDataMatch) {
        throw new Error('Could not parse profile payload');
    }

    const payload = JSON.parse(nextDataMatch[1]);
    const details = extractLiveDetails(payload);

    return {
        username,
        isLive: details.isLive,
        streamId: details.streamId,
        streamTitle: details.streamTitle,
        streamUrl: details.streamUrl || `https://www.whatnot.com/user/${encodeURIComponent(username)}`,
        thumbnailUrl: details.thumbnailUrl
    };
}

function extractLiveDetails(payload) {
    const queue = [payload];
    const visited = new Set();
    let fallbackStream;

    while (queue.length) {
        const current = queue.shift();
        if (!current || typeof current !== 'object' || visited.has(current)) continue;
        visited.add(current);

        let liveFlag = null;

        for (const [key, value] of Object.entries(current)) {
            if (typeof value === 'object' && value !== null) {
                queue.push(value);
            }

            if (typeof value === 'boolean' && LIVE_KEY_RE.test(key)) {
                liveFlag = value;
            }

            if (!fallbackStream && SHOW_KEY_RE.test(key) && value && typeof value === 'object') {
                fallbackStream = value;
            }
        }

        if (liveFlag === true) {
            const streamCandidate = getBestStreamData(current) || getBestStreamData(fallbackStream) || {};
            return {
                isLive: true,
                streamId: String(streamCandidate.id || streamCandidate.streamId || streamCandidate.showId || '' || ''),
                streamTitle: streamCandidate.title || streamCandidate.name || 'Live on Whatnot',
                streamUrl: streamCandidate.url || streamCandidate.shareUrl || streamCandidate.webUrl,
                thumbnailUrl: streamCandidate.thumbnailUrl || streamCandidate.imageUrl || streamCandidate.coverImage
            };
        }
    }

    return {
        isLive: false,
        streamId: null,
        streamTitle: null,
        streamUrl: null,
        thumbnailUrl: null
    };
}

function getBestStreamData(source) {
    if (!source || typeof source !== 'object') return null;

    if (source.id || source.streamId || source.showId) {
        return source;
    }

    for (const value of Object.values(source)) {
        if (value && typeof value === 'object') {
            const nested = getBestStreamData(value);
            if (nested) return nested;
        }
    }

    return null;
}

module.exports = WhatnotMonitor;
module.exports.parseWhatnotProfileHtml = parseWhatnotProfileHtml;
module.exports.extractLiveDetails = extractLiveDetails;
