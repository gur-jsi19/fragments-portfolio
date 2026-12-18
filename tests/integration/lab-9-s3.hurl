# Create a new text fragment
POST http://localhost:8080/v1/fragments
Content-Type: text/plain

[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}

`Hello S3!`

# Confirm the fragment was created
HTTP/1.1 201

[Captures]
url: header "Location"

# Retrieve the fragment from S3
GET {{url}}

[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}

HTTP/1.1 200

[Asserts]
header "Content-Type" startsWith "text/plain"
body == "Hello S3!"

# Delete the fragment
DELETE {{url}}

[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}

HTTP/1.1 204

# Confirm the deleted fragment no longer exists
GET {{url}}

[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}

HTTP/1.1 404
