const db = require('../persistence');
const { todosCompletedTotal } = require('../metrics');

module.exports = async (req, res) => {
    await db.updateItem(req.params.id, {
        name: req.body.name,
        completed: req.body.completed,
    });
    const item = await db.getItem(req.params.id);

    if (req.body.completed) {
        todosCompletedTotal.inc();
    }

    res.send(item);
};
