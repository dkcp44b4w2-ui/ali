import requests
import sys
from datetime import datetime, timedelta
import json

class MainTechProAPITester:
    def __init__(self, base_url="https://maint-solutions-2.preview.emergentagent.com"):
        self.base_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.admin_user = None
        self.agent_user = None
        self.test_results = []

    def run_test(self, name, method, endpoint, expected_status, data=None, params=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=params)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                if response.content:
                    try:
                        response_data = response.json()
                        print(f"   Response preview: {str(response_data)[:100]}...")
                        self.test_results.append({
                            "test": name,
                            "status": "PASS",
                            "response_preview": str(response_data)[:200]
                        })
                        return success, response_data
                    except:
                        self.test_results.append({
                            "test": name,
                            "status": "PASS",
                            "response_preview": "Non-JSON response"
                        })
                        return success, {}
                else:
                    self.test_results.append({
                        "test": name,
                        "status": "PASS",
                        "response_preview": "Empty response"
                    })
                    return success, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                error_detail = ""
                try:
                    error_data = response.json()
                    error_detail = error_data.get('detail', str(error_data))
                except:
                    error_detail = response.text[:200]
                
                self.test_results.append({
                    "test": name,
                    "status": "FAIL",
                    "expected": expected_status,
                    "actual": response.status_code,
                    "error": error_detail
                })
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            self.test_results.append({
                "test": name,
                "status": "ERROR",
                "error": str(e)
            })
            return False, {}

    def test_root_endpoint(self):
        """Test API root endpoint"""
        return self.run_test("API Root", "GET", "", 200)

    def test_admin_login(self):
        """Test admin login"""
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data={"access_code": "ADMIN2024"}
        )
        if success:
            self.admin_user = response
            print(f"   Admin logged in: {response.get('name', 'Unknown')}")
        return success

    def test_agent_login(self):
        """Test agent login"""
        success, response = self.run_test(
            "Agent Login (Omar)",
            "POST",
            "auth/login", 
            200,
            data={"access_code": "OMAR2024"}
        )
        if success:
            self.agent_user = response
            print(f"   Agent logged in: {response.get('name', 'Unknown')}")
        return success

    def test_invalid_login(self):
        """Test invalid login"""
        return self.run_test(
            "Invalid Login",
            "POST",
            "auth/login",
            401,
            data={"access_code": "INVALID"}
        )[0]

    def test_users_crud(self):
        """Test users CRUD operations"""
        # Get all users
        success, users = self.run_test("Get All Users", "GET", "users", 200)
        if not success:
            return False

        print(f"   Found {len(users)} users")

        # Create new agent (should work)
        test_user_data = {
            "name": "Test Agent",
            "email": "test@example.com",
            "access_code": f"TEST{datetime.now().strftime('%H%M%S')}",
            "role": "agent",
            "salary_type": "smic",
            "salary_config": {"base": "smic", "overtime_rate": 1.25}
        }

        success, new_user = self.run_test(
            "Create New Agent",
            "POST",
            "users",
            200,
            data=test_user_data
        )
        
        if success:
            user_id = new_user.get('id')
            
            # Update the user
            update_data = {"name": "Updated Test Agent"}
            success = self.run_test(
                "Update Agent",
                "PUT", 
                f"users/{user_id}",
                200,
                data=update_data
            )[0]
            
            # Delete the user
            if success:
                success = self.run_test(
                    "Delete Agent",
                    "DELETE",
                    f"users/{user_id}",
                    200
                )[0]

        return success

    def test_machines_crud(self):
        """Test machines CRUD operations"""
        # Get all machines
        success, machines = self.run_test("Get All Machines", "GET", "machines", 200)
        if not success:
            return False

        print(f"   Found {len(machines)} machines")

        # Create new machine
        machine_data = {
            "name": f"Test Robot {datetime.now().strftime('%H%M%S')}",
            "ref": f"TEST-{datetime.now().strftime('%H%M%S')}"
        }

        success, new_machine = self.run_test(
            "Create New Machine",
            "POST",
            "machines",
            200,
            data=machine_data
        )

        if success:
            machine_id = new_machine.get('id')
            
            # Delete the machine
            success = self.run_test(
                "Delete Machine",
                "DELETE",
                f"machines/{machine_id}",
                200
            )[0]

        return success

    def test_timesheets_crud(self):
        """Test timesheets CRUD operations"""
        if not self.agent_user:
            print("❌ No agent user available for timesheet testing")
            return False

        # Get all timesheets
        success, timesheets = self.run_test("Get All Timesheets", "GET", "timesheets", 200)
        if not success:
            return False

        print(f"   Found {len(timesheets)} timesheets")

        # Create new timesheet
        today = datetime.now().strftime('%Y-%m-%d')
        timesheet_data = {
            "user_id": self.agent_user['user_id'],
            "user_name": self.agent_user['name'],
            "date": today,
            "arrival_time": "08:00",
            "departure_time": "17:00",
            "pause_duration": 60,
            "machine_ref": "TEST-001",
            "status": "present"
        }

        success, new_timesheet = self.run_test(
            "Create Timesheet",
            "POST",
            "timesheets", 
            200,
            data=timesheet_data
        )

        if success:
            timesheet_id = new_timesheet.get('id')
            print(f"   Hours calculated: {new_timesheet.get('hours_worked', 0)}h")
            
            # Update timesheet
            update_data = {"departure_time": "18:00"}
            success = self.run_test(
                "Update Timesheet",
                "PUT",
                f"timesheets/{timesheet_id}",
                200,
                data=update_data
            )[0]
            
            # Delete timesheet
            if success:
                success = self.run_test(
                    "Delete Timesheet", 
                    "DELETE",
                    f"timesheets/{timesheet_id}",
                    200
                )[0]

        return success

    def test_reports_stats(self):
        """Test reports and statistics"""
        if not self.agent_user:
            print("❌ No agent user for stats testing")
            return False

        # Get stats for agent
        return self.run_test(
            "Get Agent Stats",
            "GET",
            "reports/stats",
            200,
            params={"user_id": self.agent_user['user_id']}
        )[0]

    def test_contact_form(self):
        """Test contact form submission"""
        contact_data = {
            "name": "Test Contact",
            "email": "test@example.com",
            "subject": "Test Subject",
            "message": "Test message for API testing",
            "phone": "+33123456789"
        }

        success, response = self.run_test(
            "Submit Contact Form",
            "POST",
            "contact",
            200,
            data=contact_data
        )
        
        if success:
            print(f"   Contact response: {response.get('message', 'No message')}")

        return success

    def test_business_logic(self):
        """Test complex business logic calculations"""
        print("\n📊 Testing Business Logic...")
        
        if not self.agent_user:
            print("❌ No agent user for business logic testing")
            return False

        # Test Saturday hours calculation
        saturday_date = datetime.now()
        while saturday_date.weekday() != 5:  # Find next Saturday
            saturday_date += timedelta(days=1)
        
        saturday_timesheet = {
            "user_id": self.agent_user['user_id'],
            "user_name": self.agent_user['name'],
            "date": saturday_date.strftime('%Y-%m-%d'),
            "arrival_time": "08:00",
            "departure_time": "16:00",
            "pause_duration": 60,
            "machine_ref": "SAT-TEST",
            "status": "present"
        }

        success, saturday_result = self.run_test(
            "Saturday Timesheet (Business Logic)",
            "POST",
            "timesheets",
            200,
            data=saturday_timesheet
        )

        if success:
            is_saturday = saturday_result.get('is_saturday', False)
            hours = saturday_result.get('hours_worked', 0)
            print(f"   Saturday detected: {is_saturday}, Hours: {hours}h")
            
            # Clean up
            self.run_test(
                "Cleanup Saturday Timesheet",
                "DELETE",
                f"timesheets/{saturday_result.get('id')}",
                200
            )

        return success

def main():
    print("🚀 Starting MainTech-Pro API Testing...")
    print("=" * 50)
    
    tester = MainTechProAPITester()

    # Test sequence
    test_methods = [
        tester.test_root_endpoint,
        tester.test_admin_login,
        tester.test_agent_login,
        tester.test_invalid_login,
        tester.test_users_crud,
        tester.test_machines_crud,
        tester.test_timesheets_crud,
        tester.test_reports_stats,
        tester.test_contact_form,
        tester.test_business_logic
    ]

    print(f"\n🔧 Running {len(test_methods)} test suites...")
    
    for test_method in test_methods:
        try:
            test_method()
        except Exception as e:
            print(f"❌ Test suite failed: {str(e)}")

    # Print final results
    print("\n" + "=" * 50)
    print("📊 FINAL TEST RESULTS")
    print("=" * 50)
    print(f"Tests run: {tester.tests_run}")
    print(f"Tests passed: {tester.tests_passed}")
    print(f"Success rate: {(tester.tests_passed/tester.tests_run*100):.1f}%")

    # Print failed tests
    failed_tests = [r for r in tester.test_results if r['status'] in ['FAIL', 'ERROR']]
    if failed_tests:
        print(f"\n❌ {len(failed_tests)} Failed Tests:")
        for test in failed_tests:
            print(f"   - {test['test']}: {test.get('error', 'Unknown error')}")

    return 0 if tester.tests_passed == tester.tests_run else 1

if __name__ == "__main__":
    sys.exit(main())