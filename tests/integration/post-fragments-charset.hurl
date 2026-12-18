
# Test creating a fragment with a charset
POST http://localhost:8080/v1/fragments
Content-Type: text/plain; charset=utf-8

[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}

`This is a charset test!`

# Check successful creation
HTTP/1.1 201

[Captures]
url: header "Location"

# Retrieve the fragment we just created
GET {{url}}
[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}

# Verify the response
HTTP/1.1 200
Content-Type: text/plain; charset=utf-8

[Asserts]
body == "This is a charset test!"
