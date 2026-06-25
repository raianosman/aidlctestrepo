const AWS = require('aws-sdk');
const TABLE_NAME = 'legacy-notes-table';
const dynamodb = new AWS.DynamoDB.DocumentClient();

exports.handler = async (event) => {
  console.log('Received event:', JSON.stringify(event, null, 2));
  console.log('User IP:', event.requestContext?.identity?.sourceIp);
  console.log('Request body:', event.body);

  const httpMethod = event.httpMethod;
  const path = event.path;
  const pathParameters = event.pathParameters;

  if (httpMethod === 'GET' && path === '/notes') {
    return await listNotes();
  }
  if (httpMethod === 'POST' && path === '/notes') {
    const body = JSON.parse(event.body);
    return await createNote(body);
  }
  if (httpMethod === 'GET' && pathParameters?.id) {
    return await getNote(pathParameters.id);
  }
  if (httpMethod === 'DELETE' && pathParameters?.id) {
    return await deleteNote(pathParameters.id);
  }

  return { statusCode: 404, body: JSON.stringify({ error: 'Not found' }) };
};

async function listNotes() {
  const result = await dynamodb.scan({ TableName: TABLE_NAME }).promise();
  return { statusCode: 200, body: JSON.stringify(result.Items) };
}

async function createNote(data) {
  const id = 'note-' + Date.now() + '-' + Math.random().toString(36).substring(2, 8);
  const title = data.title || 'Untitled';
  const content = data.content || '';
  const item = { id, title, content, createdAt: new Date().toISOString() };
  await dynamodb.put({ TableName: TABLE_NAME, Item: item }).promise();
  console.log('Created note:', item);
  return { statusCode: 201, body: JSON.stringify(item) };
}

async function getNote(id) {
  const result = await dynamodb.get({ TableName: TABLE_NAME, Key: { id } }).promise();
  if (!result.Item) {
    return { statusCode: 404, body: JSON.stringify({ error: 'Note not found', requestedId: id }) };
  }
  return { statusCode: 200, body: JSON.stringify(result.Item) };
}

async function deleteNote(id) {
  await dynamodb.delete({ TableName: TABLE_NAME, Key: { id } }).promise();
  console.log('Deleted note:', id);
  return { statusCode: 200, body: JSON.stringify({ message: 'Note deleted', id }) };
}
