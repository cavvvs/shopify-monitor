const request = require('request');

function getPingContent(discordPing) {
    if (!discordPing || !discordPing.enabled || !discordPing.type) {
        return undefined;
    }

    if (discordPing.type === 'role' && discordPing.id) return `<@&${discordPing.id}>`;
    if (discordPing.type === 'user' && discordPing.id) return `<@${discordPing.id}>`;
    if (discordPing.type === 'everyone') return '@everyone';
    return undefined;
}

module.exports = {
    sendLiveWebhook: async (webhookURL, streamDetails, discordPing) => {
        try {
            const payload = {
                content: getPingContent(discordPing),
                embeds: [{
                    author: {
                        name: `🔴 ${streamDetails.username} is now LIVE on Whatnot`,
                        url: streamDetails.streamUrl
                    },
                    color: 14899790,
                    title: streamDetails.streamTitle || 'Tap to join the live stream',
                    url: streamDetails.streamUrl,
                    thumbnail: streamDetails.thumbnailUrl ? { url: streamDetails.thumbnailUrl } : undefined,
                    footer: {
                        text: 'Whatnot Live Monitor'
                    },
                    fields: [
                        {
                            name: 'Streamer',
                            value: `@${streamDetails.username}`,
                            inline: true
                        },
                        {
                            name: 'Status',
                            value: 'Live',
                            inline: true
                        }
                    ],
                    timestamp: new Date().toISOString()
                }]
            };

            request.post({
                url: webhookURL,
                headers: {
                    'content-type': 'application/json'
                },
                body: JSON.stringify(payload)
            });
        } catch (webhookError) {
            console.error('WEBHOOK: ' + webhookError.message);
        }
    }
};
