
# Test unsupported Content-Type
POST http://localhost:8080/v1/fragments
Content-Type: application/xml

[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}

`<fragment>This is a fragment</fragment>`

# Unsupported Media Type
HTTP/1.1 415
