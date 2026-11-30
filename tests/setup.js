const request = require("supertest");

// Supertest binds an unspecified address but always connects through IPv4.
// On hosts with separate IPv4/IPv6 listeners, that can reach a different server.
// Match the loopback family to the server we actually started.
const serverAddress = request.Test.prototype.serverAddress;
request.Test.prototype.serverAddress = function (app, path) {
  const url = serverAddress.call(this, app, path);
  const address = app.address();
  return address?.family === "IPv6" && ["::", "::1"].includes(address.address)
    ? url.replace("127.0.0.1", "[::1]")
    : url;
};
