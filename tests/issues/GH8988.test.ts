import { EntitySchema } from '@mikro-orm/core';
import { MikroORM } from '@mikro-orm/sqlite';

const PostV1 = new EntitySchema({
  name: 'Post',
  tableName: 'post',
  properties: {
    id: { type: 'integer', primary: true },
    title: { type: 'string' },
  },
});

const PostV2 = new EntitySchema({
  name: 'Post',
  tableName: 'post',
  properties: {
    id: { type: 'integer', primary: true },
    title: { type: 'string' },
    createdAt: { type: 'datetime', defaultRaw: 'current_timestamp' },
  },
});

const PostV3 = new EntitySchema({
  name: 'Post',
  tableName: 'post',
  properties: {
    id: { type: 'integer', primary: true },
    title: { type: 'string' },
    titleLength: { type: 'integer', generated: '(length(title)) stored' },
  },
});

describe('sqlite: adding columns that cannot be added in place (GH 8988)', () => {
  let orm: MikroORM;

  beforeEach(async () => {
    orm = await MikroORM.init({ dbName: ':memory:', entities: [PostV1] });
    await orm.schema.create();
    await orm.em.getConnection().execute(`insert into post (id, title) values (1, 'hello')`);
  });

  afterEach(() => orm.close(true));

  test.each([
    ['non-constant default', PostV2, 'created_at'],
    ['stored generated column', PostV3, 'title_length'],
  ])('schema update keeps the rows when adding a %s', async (_label, next, column) => {
    orm.discoverEntity(next, PostV1);

    const diff = await orm.schema.getUpdateSchemaMigrationSQL({ wrap: false });
    await orm.schema.execute(diff.up);

    const rows = await orm.em.getConnection().execute('select * from post');
    expect(rows).toHaveLength(1);
    expect(rows[0].title).toBe('hello');
    expect(rows[0][column]).not.toBeNull();
  });
});
