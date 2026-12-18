
# Health Check Test
GET http://localhost:8080

# We should get back an HTTP 1.1 200 response
HTTP/1.1 200

# We should get back a non-cacheable response
Cache-Control: no-cache

# Extra checks to perform against the response
[Asserts]

# Check that the status is "ok"
jsonpath "$.status" == "ok"

# Check that the author is a string
jsonpath "$.author" isString

# Check that githubUrl is a valid GitHub URL
jsonpath "$.githubUrl" matches /^https:\/\/github.com\/.+/

# Check that version follows x.y.z format
jsonpath "$.version" matches /^\d+\.\d+\.\d+$/
