create table reader (id integer primary key, name text not null);
create table shelf (id integer primary key, reader_id integer not null references reader (id), name text not null);
create table book (id integer primary key, title text not null, year integer not null);
