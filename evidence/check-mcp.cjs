"use strict";
// Node.js 18+. With --browser, open the printed loopback address in a browser.
// Each request for / performs a fresh read-only call to the Microsoft Learn MCP.
const {createServer} = require("node:http");
const endpoint = "https://learn.microsoft.com/api/mcp";
const query = "Microsoft Edge DevTools mobile device emulation limitations actual mobile device first order approximation";

async function check() {
  let session;
  const protocol = "2025-03-26";
  async function rpc(method, params, id) {
    const request = {jsonrpc: "2.0", method, params, id};
    const headers = {Accept: "application/json, text/event-stream", "Content-Type": "application/json"};
    if (session) Object.assign(headers, {"Mcp-Session-Id": session, "MCP-Protocol-Version": protocol});
    const res = await fetch(endpoint, {method: "POST", headers, body: JSON.stringify(request), signal: AbortSignal.timeout(30000)});
    if (!res.ok) throw Error(method + " HTTP " + res.status);
    session = res.headers.get("mcp-session-id") ?? session;
    const text = await res.text();
    if (!id) return;
    const event = res.headers.get("content-type").includes("text/event-stream")
      ? text.split(/\r?\n/).filter(line => line.startsWith("data:")).map(line => JSON.parse(line.slice(5))).find(data => data.id === id)
      : JSON.parse(text);
    if (!event || event.error || event.result?.isError) throw Error(method + " returned an error");
    return {result: event.result, status: res.status};
  }
  const init = await rpc("initialize", {protocolVersion: protocol, capabilities: {}, clientInfo: {name: "level-up-defense", version: "1.0"}}, 1);
  await rpc("notifications/initialized", {});
  const tools = await rpc("tools/list", {}, 2);
  const tool = tools.result.tools.find(t => t.name === "microsoft_docs_search");
  if (!tool) throw Error("The requested tool is unavailable.");
  const reply = await rpc("tools/call", {name: tool.name, arguments: {query}}, 3);
  const items = JSON.parse(reply.result.content.find(c => c.type === "text").text).results;
  const article = items.find(row => row.title.startsWith("Emulate mobile devices")) || items[0];
  const sentence = article.content.match(/For the most robust testing,[^.]+\./i)?.[0] ?? "";
  return [
    init.result.serverInfo.name + "  " + init.result.serverInfo.version,
    endpoint, new Date().toISOString(), "",
    "REQUEST    tools/call  (JSON-RPC 2.0)", "tool       " + tool.name,
    "query      " + query, "",
    "RESPONSE   HTTP " + reply.status + " | results: " + items.length,
    "title      " + article.title, "source     " + article.contentUrl,
    ...(sentence ? ["excerpt    " + sentence] : []), ""
  ].join("\n");
}

if (process.argv.includes("--browser")) {
  const server = createServer(async (req, res) => {
    if (req.method !== "GET" || req.url !== "/") { res.writeHead(404); res.end(); return; }
    try {
      const report = await check();
      res.writeHead(200, {"Content-Type": "text/plain; charset=UTF-8", "Cache-Control": "no-store"});
      res.end(report);
    } catch (e) { res.writeHead(502); res.end(e.message); }
  });
  server.listen(0, "127.0.0.1", () => console.log("http://127.0.0.1:" + server.address().port + "/"));
} else {
  check().then(console.log).catch(e => { console.error(e.message); process.exitCode = 1; });
}
