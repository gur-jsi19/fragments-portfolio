# Test for a route that does not exist
GET http://localhost:8080/no-such-route

# Expect HTTP 404 Not Found
HTTP/1.1 404
