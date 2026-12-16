'use strict';
// Execute the LuCI view with an in-memory per-tab store, without a browser or router.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const source = fs.readFileSync('package/luci-app-kokawu-upgrade/htdocs/luci-static/resources/view/system/kokawu-upgrade.js', 'utf8');
const memory = new Map();
const storage = { getItem: k => memory.get(k) || null, setItem: (k,v) => memory.set(k,v), removeItem: k => memory.delete(k) };
function load(store = storage) {
    return new Function('view','rpc','sessionStorage',source)({extend: v => v}, {declare: () => {}}, store);
}
const current = {version:'old', build_id:1, commit:'aaaa'};
const latest = {version:'new', build_id:2, commit:'bbbb'};
const running = {state:'upgrading', boot_id:'boot1', current, latest};
const fresh = {state:'idle', boot_id:'boot2', current:latest};
assert.match(load().result(running), /尚未确认/);
assert.match(load().result({...running, state:'idle'}), /尚未确认/);
assert.match(load().result({...fresh, current}), /未运行目标/);
assert.equal(memory.size, 0);
for (const mismatch of [{commit:'aaaa'}, {build_id:3}, {version:'other'}]) {
    load().remember(running);
    assert.match(load().result({...fresh, current:{...latest, ...mismatch}}), /未运行目标/);
}
load().remember(running);
assert.match(load().result(fresh), /已核实/);
assert.equal(load().result(fresh), '');
load().remember(running);
assert.equal(load().result({...running, state:'error'}), '');
assert.equal(memory.size, 0);
const blocked = load(null);
blocked.remember(running);
assert.match(blocked.result(fresh), /已核实/);
console.log('Upgrade result checks passed');
