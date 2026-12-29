# Giocare senza internet

Fino a 16 persone. I telefoni si collegano al Mac con il Wi-Fi: internet non serve.

## Prima, a casa con internet
1. Apri l'app Formula Folle, entra nella scelta dei pianeti e lasciala aperta qualche minuto: scarica mappe, piloti e kart (circa 50 MB) e li tiene sul Mac.
2. Chiudila e riaprila con il Wi-Fi del Mac spento: se parte e le piste sono complete, sei pronto.

## La rete
**Con un piccolo router (la strada più semplice).** Si accende, anche con una batteria esterna. Mac e telefoni entrano nel suo Wi-Fi.

**Con il solo Mac.** Non provato da noi. Si fa una volta sola nel Terminale:

```
sudo networksetup -createnetworkservice AdHoc lo0
sudo networksetup -setmanual AdHoc 10.10.10.1 255.255.255.255
```

Poi, ogni volta: Impostazioni di Sistema, Generali, Condivisione, Condivisione Internet. Condividi da «AdHoc» a «Wi-Fi», scegli nome e password, accendi. Finché è accesa il Wi-Fi del Mac non può collegarsi a un'altra rete. Per togliere tutto: `sudo networksetup -removenetworkservice AdHoc`.

## Si gioca
1. Prima la rete, poi l'app: dopo qualche secondo il QR passa da solo a «Solo telefoni sulla stessa rete del Mac».
2. Ognuno entra nel Wi-Fi e, se il telefono avvisa che non c'è internet, sceglie di restare collegato. Poi inquadra il QR.
3. La prima volta ognuno si registra: i profili fatti online non ci sono, stanno in un altro archivio.
4. Per sterzare inclinando: Impostazioni del telecomando, «Attiva l'inclinazione», e si accetta l'avviso.
