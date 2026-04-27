let canRunSqlite = true;
try {
    require('sqlite3');
} catch {
    canRunSqlite = false;
}

const describeOrSkip = canRunSqlite ? describe : describe.skip;

describe('Persistence selector', () => {
    const originalEnv = process.env.MYSQL_HOST;

    afterEach(() => {
        if (originalEnv) {
            process.env.MYSQL_HOST = originalEnv;
        } else {
            delete process.env.MYSQL_HOST;
        }
        jest.resetModules();
    });

    describeOrSkip('when MYSQL_HOST is not set', () => {
        test('uses SQLite and exposes all required methods', () => {
            delete process.env.MYSQL_HOST;
            const db = require('../../src/persistence');
            expect(db.init).toBeDefined();
            expect(db.getItems).toBeDefined();
            expect(db.storeItem).toBeDefined();
            expect(db.updateItem).toBeDefined();
            expect(db.removeItem).toBeDefined();
            expect(db.teardown).toBeDefined();
        });
    });
});
