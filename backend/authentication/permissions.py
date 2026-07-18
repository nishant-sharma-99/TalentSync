from rest_framework import permissions

class IsRecruiter(permissions.BasePermission):
    """
    Custom permission to allow write access only to users registered as Recruiters.
    """
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == 'RECRUITER'


class IsRecruiterOrReadOnly(permissions.BasePermission):
    """
    Custom permission to allow read-only access to any authenticated candidate/student,
    but restricts write access (create, update, delete) to Recruiters.
    """
    def has_permission(self, request, view):
        # Must be logged in to view or edit jobs
        if not request.user or not request.user.is_authenticated:
            return False
            
        # Read-only operations are safe (GET, HEAD, OPTIONS)
        if request.method in permissions.SAFE_METHODS:
            return True
            
        # Write operations are restricted strictly to recruiters
        return request.user.role == 'RECRUITER'
