# Create a private fragment
POST http://localhost:8080/v1/fragments
Content-Type: text/plain
[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}
`Private fragment`
HTTP 201
[Captures]
fragmentId: jsonpath "$.fragment.id"
[Asserts]
jsonpath "$.status" == "ok"

# List fragment IDs
GET http://localhost:8080/v1/fragments
[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}
HTTP 200
[Asserts]
jsonpath "$.status" == "ok"
body contains "{{fragmentId}}"

# List expanded fragment metadata
GET http://localhost:8080/v1/fragments?expand=1
[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}
HTTP 200
[Asserts]
jsonpath "$.status" == "ok"
body contains "{{fragmentId}}"
body contains "ownerId"

# Retrieve metadata using the official endpoint
GET http://localhost:8080/v1/fragments/{{fragmentId}}/metadata
[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}
HTTP 200
[Asserts]
jsonpath "$.fragment.id" == "{{fragmentId}}"
jsonpath "$.fragment.type" == "text/plain"
jsonpath "$.fragment.size" == 16

# Reject unauthenticated listing
GET http://localhost:8080/v1/fragments
HTTP 401

# Reject unauthenticated retrieval
GET http://localhost:8080/v1/fragments/{{fragmentId}}
HTTP 401

# Another user cannot see the fragment in their list
GET http://localhost:8080/v1/fragments
[BasicAuth]
test-user2@fragments-testing.com: test-password2
HTTP 200
[Asserts]
body not contains "{{fragmentId}}"

# Another user cannot retrieve the fragment
GET http://localhost:8080/v1/fragments/{{fragmentId}}
[BasicAuth]
test-user2@fragments-testing.com: test-password2
HTTP 404

# Another user cannot retrieve metadata
GET http://localhost:8080/v1/fragments/{{fragmentId}}/metadata
[BasicAuth]
test-user2@fragments-testing.com: test-password2
HTTP 404

# Another user cannot update the fragment
PUT http://localhost:8080/v1/fragments/{{fragmentId}}
Content-Type: text/plain
[BasicAuth]
test-user2@fragments-testing.com: test-password2
`Unauthorized update`
HTTP 404

# Another user cannot delete the fragment
DELETE http://localhost:8080/v1/fragments/{{fragmentId}}
[BasicAuth]
test-user2@fragments-testing.com: test-password2
HTTP 404

# Confirm the original data is unchanged
GET http://localhost:8080/v1/fragments/{{fragmentId}}
[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}
HTTP 200
[Asserts]
body == "Private fragment"

# The original owner can delete the fragment
DELETE http://localhost:8080/v1/fragments/{{fragmentId}}
[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}
HTTP 204

# Confirm deleted metadata is unavailable
GET http://localhost:8080/v1/fragments/{{fragmentId}}/metadata
[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}
HTTP 404
