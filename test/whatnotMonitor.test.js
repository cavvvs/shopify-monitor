const test = require('node:test');
const assert = require('node:assert/strict');

const {
    parseWhatnotProfileHtml,
    extractLiveDetails
} = require('../src/class/whatnotMonitor.js');

test('extractLiveDetails returns offline when no live boolean exists', () => {
    const payload = { props: { pageProps: { user: { username: 'alice' } } } };
    const details = extractLiveDetails(payload);

    assert.equal(details.isLive, false);
    assert.equal(details.streamId, null);
});

test('extractLiveDetails finds live status and stream fields', () => {
    const payload = {
        props: {
            pageProps: {
                profile: {
                    username: 'alice',
                    isLive: true,
                    liveStream: {
                        id: 'stream-123',
                        title: 'Vintage auction',
                        url: 'https://www.whatnot.com/live/stream-123',
                        thumbnailUrl: 'https://cdn.example/stream.jpg'
                    }
                }
            }
        }
    };

    const details = extractLiveDetails(payload);
    assert.equal(details.isLive, true);
    assert.equal(details.streamId, 'stream-123');
    assert.equal(details.streamTitle, 'Vintage auction');
    assert.equal(details.streamUrl, 'https://www.whatnot.com/live/stream-123');
});

test('parseWhatnotProfileHtml parses __NEXT_DATA__ script and returns normalized output', () => {
    const payload = {
        props: {
            pageProps: {
                streamer: {
                    currentlyLive: true,
                    show: {
                        showId: 'show-999',
                        name: 'Pokemon break'
                    }
                }
            }
        }
    };

    const html = `
    <html>
      <head></head>
      <body>
        <script id="__NEXT_DATA__" type="application/json">${JSON.stringify(payload)}</script>
      </body>
    </html>`;

    const details = parseWhatnotProfileHtml(html, 'bob');
    assert.equal(details.isLive, true);
    assert.equal(details.streamId, 'show-999');
    assert.equal(details.streamTitle, 'Pokemon break');
    assert.match(details.streamUrl, /\/user\/bob$/);
});
