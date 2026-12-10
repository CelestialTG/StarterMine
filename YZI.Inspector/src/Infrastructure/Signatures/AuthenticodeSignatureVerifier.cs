using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;
using YZI.Inspector.Core;

namespace YZI.Inspector.Infrastructure.Signatures;

/// <summary>
/// Reads Authenticode signature information without elevating, modifying or
/// executing anything. Unsigned and unreadable files are reported honestly.
/// </summary>
public sealed class AuthenticodeSignatureVerifier : ISignatureVerifier
{
    private readonly IAppLogger? _logger;

    public AuthenticodeSignatureVerifier(IAppLogger? logger = null) => _logger = logger;

    public SignatureInfo Verify(string path)
    {
        if (!OperatingSystem.IsWindows())
            return new SignatureInfo(Availability.NotApplicable, null, null, null, null);

        try
        {
            using var cert = X509Certificate.CreateFromSignedFile(path);
            DateTimeOffset? validFrom = null, validTo = null;
            try
            {
                validFrom = cert.NotBefore.ToUniversalTime();
                validTo = cert.NotAfter.ToUniversalTime();
            }
            catch
            {
                // Some certificates expose no readable validity window.
            }

            return new SignatureInfo(Availability.Available, cert.Subject, cert.Issuer, validFrom, validTo);
        }
        catch (CryptographicException)
        {
            // No valid Authenticode signature present.
            return new SignatureInfo(Availability.Unavailable, null, null, null, null);
        }
        catch (PlatformNotSupportedException)
        {
            return new SignatureInfo(Availability.NotApplicable, null, null, null, null);
        }
        catch (UnauthorizedAccessException)
        {
            return new SignatureInfo(Availability.Unavailable, null, null, null, null);
        }
        catch (IOException ex)
        {
            _logger?.Debug("SignatureVerifier", $"Cannot read signature of {path}: {ex.Message}");
            return new SignatureInfo(Availability.Unavailable, null, null, null, null);
        }
        catch (Exception ex)
        {
            _logger?.Debug("SignatureVerifier", $"Signature check failed for {path}: {ex.Message}");
            return new SignatureInfo(Availability.NotApplicable, null, null, null, null);
        }
    }
}
