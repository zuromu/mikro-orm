import { defineEntity, MikroORM, p } from '@mikro-orm/sqlite';

const AuthorSchema = defineEntity({
  name: 'author',
  properties: {
    id: p.integer().primary(),
    books: () => p.oneToMany(Book).mappedBy('author'),
  },
});
class Author extends AuthorSchema.class {}
AuthorSchema.setClass(Author);

const BookSchema = defineEntity({
  name: 'book',
  properties: {
    id: p.integer().primary(),
    author: () => p.manyToOne(Author),
  },
});
class Book extends BookSchema.class {}
BookSchema.setClass(Book);

let orm: MikroORM;

beforeAll(async () => {
  orm = await MikroORM.init({ entities: [Author, Book], dbName: ':memory:' });
  await orm.schema.create();
  const em = orm.em.fork();
  em.create(Author, { id: 1 });
  em.create(Author, { id: 2 });
  em.create(Book, { id: 1, author: 1 });
  await em.flush();
});

afterAll(() => orm.close(true));

test('collection operator subqueries resolve joins when the entity name differs from the class name', async () => {
  const em = orm.em.fork();
  const some = await em.find(Author, { books: { $some: {} } });
  expect(some.map(a => a.id)).toEqual([1]);

  const none = await em.find(Author, { books: { $none: {} } });
  expect(none.map(a => a.id)).toEqual([2]);
});
