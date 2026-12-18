
# Authenticated POST to /v1/fragments
POST http://localhost:8080/v1/fragments
Content-Type: text/plain

[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}

`This is a fragment!`

# We expect HTTP 201 Created
HTTP/1.1 201

# Check the response metadata
[Asserts]

# Location header should contain the new fragment ID
header "Location" matches "^http://localhost:8080/v1/fragments/[A-Za-z0-9_-]+$"

# Response status should be ok
jsonpath "$.status" == "ok"

# Fragment ID should be a UUID
jsonpath "$.fragment.id" matches "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$"


# Owner ID should be hexadecimal
jsonpath "$.fragment.ownerId" matches "^[0-9a-fA-F]+$"

# Created and updated dates should be strings
jsonpath "$.fragment.created" isString
jsonpath "$.fragment.updated" isString

# Check fragment type and size
jsonpath "$.fragment.type" == "text/plain"
jsonpath "$.fragment.size" == 19


# Capture the Location URL of the new fragment
[Captures]
url: header "Location"

# Retrieve the fragment we just created
GET {{url}}
[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}

# Verify the response
HTTP/1.1 200
Content-Type: text/plain; charset=utf-8
Content-Length: 19

[Asserts]
body == "This is a fragment!"
