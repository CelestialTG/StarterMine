using System.Security.Cryptography;

namespace YZI.Inspector.Detection;

/// <summary>
/// Detached-signature verification for rule database updates (RSA-PSS, SHA-256).
/// Used only to accept updates from a configured trusted source.
/// </summary>
public static class RuleFileSignature
{
    /// <summary>
    /// Verifies <paramref name="signature"/> over <paramref name="payload"/>.
    /// Returns false on any cryptographic failure — never throws.
    /// </summary>
    public static bool TryVerify(byte[] payload, byte[] signature, string publicKeyPem)
    {
        if (payload == null || signature == null || string.IsNullOrWhiteSpace(publicKeyPem)) return false;
        try
        {
            using var rsa = RSA.Create();
            rsa.ImportFromPem(publicKeyPem);
            return rsa.VerifyData(payload, signature, HashAlgorithmName.SHA256, RSASignaturePadding.Pss);
        }
        catch (CryptographicException)
        {
            return false;
        }
        catch (ArgumentException)
        {
            return false;
        }
    }

    /// <summary>Computes a fingerprint (SHA-256 hex) of a payload for logging.</summary>
    public static string Fingerprint(byte[] payload) =>
        Convert.ToHexString(SHA256.HashData(payload)).ToLowerInvariant();
}
