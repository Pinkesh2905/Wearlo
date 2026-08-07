from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework import status

User = get_user_model()

class AccountsTest(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_user_registration(self):
        payload = {
            'email': 'newuser@example.com',
            'password': 'Password123!',
            'confirm_password': 'Password123!',
            'unit_preference': 'C'
        }
        response = self.client.post('/api/auth/register/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn('tokens', response.data)
        self.assertIn('access', response.data['tokens'])
        self.assertFalse(response.data['user']['has_completed_onboarding'])
        self.assertTrue(User.objects.filter(email='newuser@example.com').exists())

    def test_user_login(self):
        User.objects.create_user(email='user@example.com', password='Password123!')
        payload = {
            'email': 'user@example.com',
            'password': 'Password123!'
        }
        response = self.client.post('/api/auth/login/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('access', response.data)
        self.assertIn('refresh', response.data)

    def test_profile_retrieval(self):
        user = User.objects.create_user(email='profile@example.com', password='Password123!')
        self.client.force_authenticate(user=user)
        response = self.client.get('/api/auth/profile/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['email'], 'profile@example.com')
        self.assertFalse(response.data['has_completed_onboarding'])

    def test_update_has_completed_onboarding_via_patch(self):
        user = User.objects.create_user(email='onboarding@example.com', password='Password123!')
        self.assertFalse(user.has_completed_onboarding)

        self.client.force_authenticate(user=user)
        patch_response = self.client.patch(
            '/api/auth/profile/',
            {'has_completed_onboarding': True},
            format='json'
        )
        self.assertEqual(patch_response.status_code, status.HTTP_200_OK)
        self.assertTrue(patch_response.data['has_completed_onboarding'])

        user.refresh_from_db()
        self.assertTrue(user.has_completed_onboarding)

        # Confirm GET persistence
        get_response = self.client.get('/api/auth/profile/')
        self.assertEqual(get_response.status_code, status.HTTP_200_OK)
        self.assertTrue(get_response.data['has_completed_onboarding'])

