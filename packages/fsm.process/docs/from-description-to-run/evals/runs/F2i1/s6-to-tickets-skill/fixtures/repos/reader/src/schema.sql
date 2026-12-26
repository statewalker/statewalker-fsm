create table reader (id integer primary key, name text not null);
create table article (id integer primary key, title text not null, body text not null, published_at integer not null);
