# Create a PNG fragment
POST http://localhost:8080/v1/fragments
Content-Type: image/png
[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}
file,fixtures/test.png;
HTTP 201
[Captures]
imageId: jsonpath "$.fragment.id"
[Asserts]
jsonpath "$.status" == "ok"
jsonpath "$.fragment.type" == "image/png"

# Retrieve the original PNG
GET http://localhost:8080/v1/fragments/{{imageId}}
Accept: image/png
[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}
HTTP 200
Content-Type: image/png
file,fixtures/test.png;

# Convert PNG to JPEG
GET http://localhost:8080/v1/fragments/{{imageId}}
Accept: image/jpeg
[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}
HTTP 200
Content-Type: image/jpeg
[Asserts]
bytes startsWith hex,ffd8ff;

# Reject unsupported conversion
GET http://localhost:8080/v1/fragments/{{imageId}}
Accept: application/json
[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}
HTTP 406
[Asserts]
jsonpath "$.status" == "error"

# Verify original PNG remains unchanged
GET http://localhost:8080/v1/fragments/{{imageId}}
Accept: image/png
[BasicAuth]
test-user1@fragments-testing.com: {{test_password}}
HTTP 200
Content-Type: image/png
file,fixtures/test.png;
