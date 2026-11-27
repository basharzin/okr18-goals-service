// The audit line is written for every goal event, and the SNS message carries the type as a filter attribute.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createEvents } = require('../src/events');

test('publish writes one audit line (who, which goal, from/to) and sends the event to SNS', async (t) => {
    const sent = [];
    const lines = [];
    t.mock.method(console, 'log', (line) => lines.push(line));
    const events = createEvents({ topicArn: 'arn:aws:sns:us-east-1:000000000000:okr-events', client: { send: async (cmd) => sent.push(cmd.input) } });

    await events.publish('goal.achieved', { goalId: 'g1', userId: 'u1', title: 'Secret plan' }, { from: 'ON_TRACK', to: 'ACHIEVED' });

    const audit = JSON.parse(lines[0]);
    assert.equal(audit.audit, 'goal.achieved');
    assert.equal(audit.userId, 'u1');
    assert.equal(audit.goalId, 'g1');
    assert.equal(audit.to, 'ACHIEVED');
    assert.ok(!lines[0].includes('Secret plan'));          // goal text never goes to the logs
    assert.equal(sent[0].MessageAttributes.eventType.StringValue, 'goal.achieved');
});
