const crypto = require('crypto');
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, ScanCommand, PutCommand, GetCommand, DeleteCommand } = require('@aws-sdk/lib-dynamodb');
const { authenticate } = require('./middleware/auth');
const { createNoteSchema, noteIdSchema, listNotesQuerySchema } = require('./schemas/notes');
const { AppError, ValidationError, NotFoundError, handleError } = require('./utils/errors');
const { success, error } = require('./utils/response');
const logger = require('./utils/logger');

const client = DynamoDBDocumentClient.from(new DynamoDBClient());
const TABLE_NAME = process.env.TABLE_NAME;

exports.handler = async (event) => {
  logger.info('request', { method: event.httpMethod, path: event.path });

  if (event.httpMethod === 'OPTIONS') {
    return success(200, {});
  }

  const auth = authenticate(event);
  if (auth.error) {
    return error(auth.error.statusCode, auth.error.message);
  }

  try {
    const { httpMethod, path, pathParameters } = event;

    if (httpMethod === 'GET' && path === '/notes') {
      return await listNotes(event.queryStringParameters);
    }
    if (httpMethod === 'POST' && path === '/notes') {
      return await createNote(event.body);
    }
    if (httpMethod === 'GET' && pathParameters?.id) {
      return await getNote(pathParameters.id);
    }
    if (httpMethod === 'DELETE' && pathParameters?.id) {
      return await deleteNote(pathParameters.id);
    }

    return error(404, 'Not found');
  } catch (err) {
    const { statusCode, message } = handleError(err);
    logger.error('unhandled', { statusCode });
    return error(statusCode, message);
  }
};

async function listNotes(queryParams) {
  const parsed = listNotesQuerySchema.safeParse(queryParams || {});
  if (!parsed.success) {
    return error(400, parsed.error.issues.map(i => i.message).join(', '));
  }

  const result = await client.send(new ScanCommand({ TableName: TABLE_NAME }));
  return success(200, result.Items);
}

async function createNote(body) {
  let data;
  try {
    data = JSON.parse(body || '{}');
  } catch (e) {
    throw new ValidationError('Malformed JSON in request body');
  }

  const parsed = createNoteSchema.safeParse(data);
  if (!parsed.success) {
    return error(400, parsed.error.issues.map(i => i.message).join(', '));
  }

  const item = {
    id: crypto.randomUUID(),
    title: parsed.data.title,
    content: parsed.data.content,
    createdAt: new Date().toISOString(),
  };

  await client.send(new PutCommand({ TableName: TABLE_NAME, Item: item }));
  logger.info('note_created', { noteId: item.id });
  return success(201, item);
}

async function getNote(id) {
  const valid = noteIdSchema.safeParse(id);
  if (!valid.success) {
    return error(400, 'Invalid note ID format');
  }

  const result = await client.send(new GetCommand({ TableName: TABLE_NAME, Key: { id } }));
  if (!result.Item) {
    throw new NotFoundError('Note not found');
  }
  return success(200, result.Item);
}

async function deleteNote(id) {
  const valid = noteIdSchema.safeParse(id);
  if (!valid.success) {
    return error(400, 'Invalid note ID format');
  }

  await client.send(new DeleteCommand({ TableName: TABLE_NAME, Key: { id } }));
  logger.info('note_deleted', { noteId: id });
  return success(200, { message: 'Note deleted', id });
}
