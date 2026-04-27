const crypto = require('node:crypto');
const db = require('../persistence');
const { todosCreatedTotal } = require('../metrics');

module.exports = async (req, res) => {
    const item = {
        id: crypto.randomUUID(),
        name: req.body.name,
        completed: false,
    };

    await db.storeItem(item);
    todosCreatedTotal.inc();
    res.send(item);
};
