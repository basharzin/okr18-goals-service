// ---------------------------------------------------------------
// Publishes goal events to the shared SNS topic (EVENTS_TOPIC_ARN).
// Each message carries the event type as a message attribute, so every
// SQS queue can subscribe with a filter and receive only what it handles.
//
// Envelope: { type, goalId, userId, at, data }
// Types:    goal.activated, goal.at_risk, goal.back_on_track,
//           goal.achieved, goal.abandoned, goal.reopened, goal.deleted
// ---------------------------------------------------------------
const { SNSClient, PublishCommand } = require('@aws-sdk/client-sns');

// Audit trail: one CloudWatch line per state change or delete, written before the event
// is sent, so it is there even if SNS fails. It names who and which goal, never goal text.
function audit(type, goal, data) {
    console.log(JSON.stringify({ service: 'goals', audit: type, userId: goal.userId, goalId: goal.goalId,
        from: data.from, to: data.to, at: new Date().toISOString() }));
}

function createEvents({ topicArn = process.env.EVENTS_TOPIC_ARN, client } = {}) {
    if (!topicArn) {
        if (process.env.NODE_ENV === 'production') throw new Error('EVENTS_TOPIC_ARN is not set.');
        console.warn('EVENTS_TOPIC_ARN not set: events are only logged.');
        return { publish: async (type, goal, data = {}) => audit(type, goal, data) };
    }
    const sns = client || new SNSClient({});

    async function publish(type, goal, data = {}) {
        audit(type, goal, data);
        const message = { type, goalId: goal.goalId, userId: goal.userId, at: new Date().toISOString(), data };
        await sns.send(new PublishCommand({
            TopicArn: topicArn,
            Message: JSON.stringify(message),
            MessageAttributes: { eventType: { DataType: 'String', StringValue: type } }
        }));
    }

    return { publish };
}

module.exports = { createEvents };
