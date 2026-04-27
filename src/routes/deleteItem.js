const db = require('../persistence');
const { todosDeletedTotal } = require('../metrics');

module.exports = async (req, res) => {
    await db.removeItem(req.params.id);
    todosDeletedTotal.inc();
    res.sendStatus(200);
};
