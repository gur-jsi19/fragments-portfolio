# Create a Markdown fragment
POST http://localhost:8080/v1/fragments
Content-Type: text/markdown
[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}
`# Original Heading`
HTTP 201
[Captures]
fragmentId: jsonpath "$.fragment.id"
[Asserts]
jsonpath "$.status" == "ok"
jsonpath "$.fragment.type" == "text/markdown"

# Retrieve the original fragment
GET http://localhost:8080/v1/fragments/{{fragmentId}}
[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}
HTTP 200
[Asserts]
body == "# Original Heading"

# Convert Markdown to HTML
GET http://localhost:8080/v1/fragments/{{fragmentId}}
Accept: text/html
[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}
HTTP 200
[Asserts]
header "Content-Type" contains "text/html"
body contains "<h1>Original Heading</h1>"

# Update the existing fragment
PUT http://localhost:8080/v1/fragments/{{fragmentId}}
Content-Type: text/markdown
[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}
`# Updated Heading`
HTTP 200
[Asserts]
jsonpath "$.status" == "ok"
jsonpath "$.fragment.id" == "{{fragmentId}}"
jsonpath "$.fragment.size" == 17

# Verify the updated content
GET http://localhost:8080/v1/fragments/{{fragmentId}}
[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}
HTTP 200
[Asserts]
body == "# Updated Heading"

# Verify updated metadata
GET http://localhost:8080/v1/fragments/{{fragmentId}}/info
[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}
HTTP 200
[Asserts]
jsonpath "$.fragment.id" == "{{fragmentId}}"
jsonpath "$.fragment.type" == "text/markdown"
jsonpath "$.fragment.size" == 17

# Reject changing the fragment type
PUT http://localhost:8080/v1/fragments/{{fragmentId}}
Content-Type: text/plain
[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}
`Invalid type change`
HTTP 400
[Asserts]
jsonpath "$.status" == "error"

# Delete the fragment
# Delete the fragment
DELETE http://localhost:8080/v1/fragments/{{fragmentId}}
[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}
HTTP 204

# Verify the fragment no longer exists
GET http://localhost:8080/v1/fragments/{{fragmentId}}
[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}
HTTP 404
[Asserts]
jsonpath "$.status" == "error"
