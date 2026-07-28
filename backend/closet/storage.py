from django.conf import settings
import boto3
from botocore.exceptions import ClientError

def get_signed_url(image_field, request=None, expiration=3600):
    """
    Generates a signed URL for an image field.
    If S3 is enabled, generates a presigned S3 GET URL with expiration.
    Otherwise, returns the absolute media URL for local storage.
    """
    if not image_field or not hasattr(image_field, 'name') or not image_field.name:
        return None

    if getattr(settings, 'USE_S3', False):
        try:
            s3_client = boto3.client(
                's3',
                aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
                aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
                region_name=getattr(settings, 'AWS_S3_REGION_NAME', 'us-east-1')
            )
            response = s3_client.generate_presigned_url(
                'get_object',
                Params={
                    'Bucket': settings.AWS_STORAGE_BUCKET_NAME,
                    'Key': image_field.name
                },
                ExpiresIn=expiration
            )
            return response
        except ClientError:
            url = image_field.url
            return request.build_absolute_uri(url) if request else url
    else:
        url = image_field.url
        return request.build_absolute_uri(url) if request else url
