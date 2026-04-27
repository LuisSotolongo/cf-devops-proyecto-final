const db = require('../../src/persistence');
const getItems = require('../../src/routes/getItems');

jest.mock('../../src/persistence', () => ({
    getItems: jest.fn(),
}));

describe('GET /items — getItems', () => {
    let req, res;

    beforeEach(() => {
        jest.clearAllMocks();
        req = {};
        res = { send: jest.fn() };
    });

    test('returns all items from the database', async () => {
        const items = [
            { id: 'abc-123', name: 'Tarea 1', completed: false },
            { id: 'def-456', name: 'Tarea 2', completed: true },
        ];
        db.getItems.mockResolvedValue(items);

        await getItems(req, res);

        expect(db.getItems).toHaveBeenCalledTimes(1);
        expect(res.send).toHaveBeenCalledWith(items);
    });

    test('returns empty array when no items exist', async () => {
        db.getItems.mockResolvedValue([]);

        await getItems(req, res);

        expect(res.send).toHaveBeenCalledWith([]);
    });
});
