const db = require('../../src/persistence');
const metrics = require('../../src/metrics');
const deleteItem = require('../../src/routes/deleteItem');

jest.mock('../../src/persistence', () => ({
    removeItem: jest.fn(),
}));

jest.mock('../../src/metrics', () => ({
    todosDeletedTotal: { inc: jest.fn() },
}));

describe('DELETE /items/:id — deleteItem', () => {
    let req, res;

    beforeEach(() => {
        jest.clearAllMocks();
        req = { params: { id: 'abc-123' } };
        res = { sendStatus: jest.fn() };
    });

    test('removes the item from the database', async () => {
        await deleteItem(req, res);

        expect(db.removeItem).toHaveBeenCalledTimes(1);
        expect(db.removeItem).toHaveBeenCalledWith('abc-123');
    });

    test('responds with status 200', async () => {
        await deleteItem(req, res);

        expect(res.sendStatus).toHaveBeenCalledWith(200);
    });

    test('increments todosDeletedTotal metric', async () => {
        await deleteItem(req, res);

        expect(metrics.todosDeletedTotal.inc).toHaveBeenCalledTimes(1);
    });
});
