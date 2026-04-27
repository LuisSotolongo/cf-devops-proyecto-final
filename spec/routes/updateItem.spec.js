const db = require('../../src/persistence');
const metrics = require('../../src/metrics');
const updateItem = require('../../src/routes/updateItem');

jest.mock('../../src/persistence', () => ({
    updateItem: jest.fn(),
    getItem: jest.fn(),
}));

jest.mock('../../src/metrics', () => ({
    todosCompletedTotal: { inc: jest.fn() },
}));

describe('PUT /items/:id — updateItem', () => {
    let req, res;

    beforeEach(() => {
        jest.clearAllMocks();
        res = { send: jest.fn() };
    });

    test('updates item name and completed status', async () => {
        req = {
            params: { id: 'abc-123' },
            body: { name: 'Tarea actualizada', completed: false },
        };
        const updatedItem = { id: 'abc-123', name: 'Tarea actualizada', completed: false };
        db.getItem.mockResolvedValue(updatedItem);

        await updateItem(req, res);

        expect(db.updateItem).toHaveBeenCalledWith('abc-123', {
            name: 'Tarea actualizada',
            completed: false,
        });
        expect(db.getItem).toHaveBeenCalledWith('abc-123');
        expect(res.send).toHaveBeenCalledWith(updatedItem);
    });

    test('increments todosCompletedTotal when marking as completed', async () => {
        req = {
            params: { id: 'abc-123' },
            body: { name: 'Tarea', completed: true },
        };
        db.getItem.mockResolvedValue({ id: 'abc-123', name: 'Tarea', completed: true });

        await updateItem(req, res);

        expect(metrics.todosCompletedTotal.inc).toHaveBeenCalledTimes(1);
    });

    test('does NOT increment todosCompletedTotal when marking as incomplete', async () => {
        req = {
            params: { id: 'abc-123' },
            body: { name: 'Tarea', completed: false },
        };
        db.getItem.mockResolvedValue({ id: 'abc-123', name: 'Tarea', completed: false });

        await updateItem(req, res);

        expect(metrics.todosCompletedTotal.inc).not.toHaveBeenCalled();
    });
});
