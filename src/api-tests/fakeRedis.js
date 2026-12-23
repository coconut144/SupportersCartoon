// Upstash Redis REST จำลองในหน่วยความจำ สำหรับเทสต์ของการ์ดอวยพรปีใหม่
// คำสั่ง EVAL รันสคริปต์ Lua ตัวจริงจาก api/_lib/newYear.js ด้วย fengari ไม่ได้เขียนผลจำลองขึ้นเอง
const { lua, lauxlib, lualib, to_luastring: L, to_jsstring: J } = require('fengari');

function createRedis() {
  const db = new Map();
  const typed = (key, make) => { if (!db.has(key)) db.set(key, make()); return db.get(key); };
  const hash = (key) => typed(key, () => new Map());
  const zset = (key) => typed(key, () => new Map());
  const sorted = (key) => [...zset(key)].sort((a, b) => a[1] - b[1]).map(([member]) => member);
  // "(5" = น้อยกว่า 5 (ไม่รวม 5), "+inf" = ไม่จำกัด
  const below = (max) => {
    if (max === '+inf') return () => true;
    return String(max).startsWith('(') ? (score) => score < Number(max.slice(1)) : (score) => score <= Number(max);
  };

  const commands = {
    INCR: (key) => { const next = Number(db.get(key) || 0) + 1; db.set(key, next); return next; },
    EXPIRE: () => 1,
    HGET: (key, field) => hash(key).get(String(field)) ?? null,
    HMGET: (key, ...fields) => fields.map((field) => hash(key).get(String(field)) ?? null),
    HGETALL: (key) => [...hash(key)].flat(),
    HSET: (key, ...pairs) => {
      for (let i = 0; i < pairs.length; i += 2) hash(key).set(String(pairs[i]), String(pairs[i + 1]));
      return pairs.length / 2;
    },
    HSETNX: (key, field, value) => { if (hash(key).has(field)) return 0; hash(key).set(field, String(value)); return 1; },
    HINCRBY: (key, field, by) => { const next = Number(hash(key).get(field) || 0) + Number(by); hash(key).set(field, String(next)); return next; },
    HDEL: (key, field) => (hash(key).delete(field) ? 1 : 0),
    ZADD: (key, score, member) => { const isNew = !zset(key).has(member); zset(key).set(member, Number(score)); return isNew ? 1 : 0; },
    ZREM: (key, member) => (zset(key).delete(member) ? 1 : 0),
    ZSCORE: (key, member) => (zset(key).has(member) ? String(zset(key).get(member)) : null),
    ZREVRANGEBYSCORE: (key, max, min, limit, offset, count) => sorted(key).reverse().filter((m) => below(max)(zset(key).get(m))).slice(offset, offset + count),
    EVAL: (script, keyCount, ...rest) => runLua(script, rest.slice(0, keyCount), rest.slice(keyCount)),
  };

  const run = ([name, ...args]) => {
    if (!commands[name]) throw new Error(`ไม่รองรับ ${name}`);
    return commands[name](...args);
  };

  function pushValue(state, value) {
    if (value === null) lua.lua_pushboolean(state, false); // Redis แปลง nil เป็น false ใน Lua
    else if (typeof value === 'number') lua.lua_pushinteger(state, value);
    else lua.lua_pushstring(state, L(String(value)));
  }

  function pushList(state, name, list) {
    lua.lua_createtable(state, list.length, 0);
    list.forEach((value, i) => { lua.lua_pushstring(state, L(String(value))); lua.lua_rawseti(state, -2, i + 1); });
    lua.lua_setglobal(state, L(name));
  }

  function runLua(script, keys, argv) {
    const state = lauxlib.luaL_newstate();
    lualib.luaL_openlibs(state);
    pushList(state, 'KEYS', keys);
    pushList(state, 'ARGV', argv);
    lua.lua_createtable(state, 0, 1);
    lua.lua_pushcfunction(state, (inner) => {
      const args = [];
      for (let i = 1; i <= lua.lua_gettop(inner); i += 1) args.push(J(lua.lua_tolstring(inner, i)));
      pushValue(inner, run(args));
      return 1;
    });
    lua.lua_setfield(state, -2, L('call'));
    lua.lua_setglobal(state, L('redis'));
    if (lauxlib.luaL_loadstring(state, L(script)) || lua.lua_pcall(state, 0, 1, 0)) throw new Error(J(lua.lua_tostring(state, -1)));
    const result = [];
    for (let i = 1; i <= lua.lua_rawlen(state, -1); i += 1) {
      lua.lua_rawgeti(state, -1, i);
      result.push(lua.lua_type(state, -1) === lua.LUA_TNUMBER ? lua.lua_tointeger(state, -1) : J(lua.lua_tostring(state, -1)));
      lua.lua_pop(state, 1);
    }
    return result;
  }

  return { db, pipeline: (list) => list.map((command) => ({ result: run(command) })) };
}

module.exports = { createRedis };
