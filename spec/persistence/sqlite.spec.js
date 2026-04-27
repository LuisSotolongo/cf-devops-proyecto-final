const os = require('os');
const path = require('path');
const fs = require('fs');

// Try to load sqlite3 — skip tests if native binary not available (e.g. compiled in Docker)
let canRunSqlite = true;
try {
    require('sqlite3');
} catch {
    canRunSqlite = false;
}

const describeOrSkip = canRunSqlite ? describe : describe.skip;

const testDbPath = path.join(os.tmpdir(), `todo-test-${Date.now()}.db`);
process.env.SQLITE_DB_LOCATION = testDbPath;
process.env.NODE_ENV = 'test';

describeOrSkip('SQLite persistence', () => {
    // eslint-disable-next-line
    const db = canRunSqlite ? require('../../src/persistence/sqlite') : null;

    afterAll(async () => {
        if (db) await db.teardown();
        if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath);
    });

    test('initializes the database', async () => {
        await db.init();
        expect(fs.existsSync(testDbPath)).toBe(true);
    });

    test('returns empty array when no items exist', async () => {
        const items = await db.getItems();
        expect(items).toEqual([]);
    });

    test('stores and retrieves an item', async () => {
        const item = { id: 'test-1', name: 'Test item', completed: false };
        await db.storeItem(item);

        const items = await db.getItems();
        expect(items).toHaveLength(1);
        expect(items[0]).toEqual(item);
    });

    test('retrieves a single item by id', async () => {
        const item = await db.getItem('test-1');
        expect(item.name).toBe('Test item');
    });

    test('returns undefined for non-existent item', async () => {
        const item = await db.getItem('non-existent');
        expect(item).toBeUndefined();
    });

    test('updates an existing item', async () => {
        await db.updateItem('test-1', { name: 'Updated', completed: true });

        const item = await db.getItem('test-1');
        expect(item.name).toBe('Updated');
        expect(item.completed).toBe(true);
    });

    test('removes an existing item', async () => {
        await db.removeItem('test-1');

        const items = await db.getItems();
        expect(items).toHaveLength(0);
    });

    test('handles multiple items', async () => {
        const items = [
            { id: 'id-1', name: 'First', completed: false },
            { id: 'id-2', name: 'Second', completed: true },
            { id: 'id-3', name: 'Third', completed: false },
        ];
        for (const item of items) await db.storeItem(item);

        const result = await db.getItems();
        expect(result).toHaveLength(3);
        expect(result[1].completed).toBe(true);

        for (const item of items) await db.removeItem(item.id);
    });
});
