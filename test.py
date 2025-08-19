from linkedin_api import Linkedin
import requests
# Authenticate using any Linkedin user account credentials
# user = '1111111111@111.edu'
user = '111111111111111111@gmail.com'
password = '111111111111111111'
api = Linkedin(user, password, authenticate=True)
# api.client._do_authentication_request('111111111111111111@1111.edu', '11111111111111111111')
# cookies = api.client._request_session_cookies()
# print(cookies)

# # cookie['lang'] = "test"
print(api.search_jobs(keywords="software developer"))