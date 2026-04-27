const db = require('../../src/persistence');
const metrics = require('../../src/metrics');
const addItem = require('../../src/routes/addItem');

jest.mock('../../src/persistence', () => ({
    storeItem: jest.fn(),
}));

jest.mock('../../src/metrics', () => ({
    todosCreatedTotal: { inc: jest.fn() },
}));

describe('POST /items — addItem', () => {
    let req, res;

    beforeEach(() => {
        jest.clearAllMocks();
        req = { body: { name: 'Comprar leche' } };
        res = { send: jest.fn() };
    });

    test('stores item with correct fields', async () => {
        await addItem(req, res);

        expect(db.storeItem).toHaveBeenCalledTimes(1);

        const stored = db.storeItem.mock.calls[0][0];
        expect(stored.name).toBe('Comprar leche');
        expect(stored.completed).toBe(false);
        expect(typeof stored.id).toBe('string');
        expect(stored.id.length).toBe(36); // UUID format
    });

    test('generates a unique UUID for each item', async () => {
        await addItem(req, res);
        await addItem(req, res);

        const id1 = db.storeItem.mock.calls[0][0].id;
        const id2 = db.storeItem.mock.calls[1][0].id;
        expect(id1).not.toBe(id2);
    });

    test('responds with the created item', async () => {
        await addItem(req, res);

        expect(res.send).toHaveBeenCalledTimes(1);
        const sent = res.send.mock.calls[0][0];
        expect(sent.name).toBe('Comprar leche');
        expect(sent.completed).toBe(false);
        expect(sent.id).toBeDefined();
    });

    test('increments todosCreatedTotal metric', async () => {
        await addItem(req, res);

        expect(metrics.todosCreatedTotal.inc).toHaveBeenCalledTimes(1);
    });
});
