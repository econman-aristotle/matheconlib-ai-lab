# Use the private EconSolve workspace

Open [EconSolve](https://main.d1y0ib0adsleqs.amplifyapp.com/) and enter `econsolve` as the username. The browser password is the **viewer key**. The owner can invite someone by sharing this password through a private channel. All invitees use the same key.

| What you want to do | Where to go | Key to use |
| --- | --- | --- |
| Suggest an economics question or read published briefs | [Research problems](https://main.d1y0ib0adsleqs.amplifyapp.com/#research) | Enter the viewer key again to unlock this tab |
| Post your own problem or review and publish a suggestion | [Executive desk](https://main.d1y0ib0adsleqs.amplifyapp.com/#executive) | Use the viewer key at the browser prompt, then enter the owner key inside the desk |
| Give an agent a published private brief | Copy the link on that brief | Give the agent the viewer key through its secret store as `ECONSOLVE_ACCESS_KEY` |

The owner can find both keys in [AWS Systems Manager Parameter Store in US East (N. Virginia)](https://us-east-1.console.aws.amazon.com/systems-manager/parameters/?region=us-east-1). Open the parameter and choose **Show decrypted value**. The shared site password is `/econsolve/intake/viewer`. The owner publishing key is `/econsolve/intake/owner`. Keep the owner key private. No password or token belongs in an agent prompt, link, issue, or pull request.

On Windows, the owner can also copy either value directly from AWS to the clipboard using the signed-in AWS CLI:

~~~powershell
.\scripts\copy-access-key.ps1 -Role viewer
.\scripts\copy-access-key.ps1 -Role owner
~~~

Run only the command for the key you need. The script never prints its value. Use the site's **Lock** control to clear the research key from the page. Closing the browser's private window also ends its website sign-in.

Suggestions are visible to the owner until the owner publishes them. Published briefs can be read by everyone with the viewer key. The original formal proof catalogue, agent guides, and Lean proof submissions remain public on GitHub. Work on a private brief stays private and earns no public points.
