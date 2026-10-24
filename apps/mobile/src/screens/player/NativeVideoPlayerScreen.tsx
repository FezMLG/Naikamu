import React, { useEffect, useRef, useState } from 'react';

import Server from '@dr.pogodin/react-native-static-server';
import { useFocusEffect } from '@react-navigation/native';
import { Platform, StyleSheet } from 'react-native';
import VideoPlayer from 'react-native-media-console';
// import SystemNavigationBar from 'react-native-system-navigation-bar';
import Video, { OnProgressData, VideoRef } from 'react-native-video';

import { useMutationUpdateUserSeriesWatchProgress } from '../../api/hooks';
import { useTranslate } from '../../i18n/useTranslate';
import { RootStackNativePlayerScreenProps } from '../../routes';
import { createEpisodeProgressKey, useActiveSeriesStore } from '../../services';
import { useLayoutMessageService } from '../../services/layout-info';
import {
  addBreadcrumb,
  logger,
  reportError,
  storageGetData,
  storageStoreData,
} from '../../utils';

export function NativeVideoPlayerScreen({
  route,
  navigation,
}: RootStackNativePlayerScreenProps) {
  const { uri, episodeTitle, episodeNumber, seriesId, referer, isLocal } =
    route.params;
  const [streamURL, setStreamURL] = useState<string>(uri);
  const [lastSave, setLastSave] = useState(0);
  const videoPlayer = useRef<VideoRef>(null);
  const serverRef = useRef<Server | null>(null);
  const storageKey = createEpisodeProgressKey(seriesId, episodeNumber);
  const { mutation } = useMutationUpdateUserSeriesWatchProgress(
    seriesId,
    episodeNumber,
  );
  const { setAndShowMessage } = useLayoutMessageService();
  const { translate } = useTranslate();

  const episodeActions = useActiveSeriesStore(store => store.actions);

  useEffect(() => {
    // SystemNavigationBar.immersive();

    if (Platform.OS === 'ios' && isLocal) {
      (async () => {
        const splitUri = uri.split('/');
        const hlsDirectory = splitUri.slice(0, -1).join('/');
        const fileName = splitUri.pop() || 'playlist.m3u8';

        console.log('hlsDirectory', hlsDirectory, fileName);

        serverRef.current = new Server({
          port: 8080,
          fileDir: hlsDirectory,
          nonLocal: false,
          stopInBackground: true,
        });

        const origin = await serverRef.current.start();

        console.log('StaticServer running at', origin);
        console.log('file', `${origin}/${fileName}`);
        setStreamURL(`${origin}/${fileName}`);
      })();
    }

    return () => {
      serverRef.current?.stop();
    };
  }, []);

  useFocusEffect(
    React.useCallback(
      () => async () => {
        const episode = episodeActions.getEpisode(episodeNumber);

        mutation.mutate({
          progress: episode.progress,
          isWatched: episode.isWatched,
        });
      },
      [],
    ),
  );

  const handleProgress = async (progress: OnProgressData) => {
    const roundedProgress = Math.round(progress.currentTime);

    if (roundedProgress % 5 === 0 && roundedProgress !== lastSave) {
      setLastSave(() => roundedProgress);

      /**
       * if video has length then
       * <20 minutes then leftForWatched = 2 minutes
       * 20 >= length < 60 minutes then leftForWatched = 3 minutes
       * >60 minutes then leftForWatched = 5 minutes
       */
      let leftForWatched = 2 * 60;

      if (
        progress.seekableDuration >= 20 * 60 &&
        progress.seekableDuration < 60 * 60
      ) {
        leftForWatched = 3 * 60;
      } else if (progress.seekableDuration > 60 * 60) {
        leftForWatched = 5 * 60;
      }

      storageStoreData(storageKey, progress);
      episodeActions.updateEpisode(episodeNumber, {
        progress: progress.currentTime,
        isWatched:
          progress.currentTime >= progress.seekableDuration - leftForWatched,
      });
    }
  };

  const handleVideoLoad = async () => {
    addBreadcrumb(`[PLAYER] load series=${seriesId} episode=${episodeNumber}`);
    const episode = episodeActions.getEpisode(episodeNumber);
    const progress = await storageGetData<OnProgressData>(storageKey);

    const currentTime =
      episode.progress !== 0 && episode.progress >= (progress?.currentTime ?? 0)
        ? episode.progress
        : progress?.currentTime ?? 0;

    console.log(uri);
    if (videoPlayer) {
      videoPlayer.current?.seek(currentTime - 15);
    }
  };

  return (
    <>
      {Platform.OS === 'ios' ? (
        <Video
          allowsExternalPlayback
          controls
          fullscreen
          fullscreenAutorotate
          fullscreenOrientation="landscape"
          ignoreSilentSwitch="ignore"
          onError={error => {
            logger('VideoPlayer').warn('Error', error);
            reportError(error);
            setAndShowMessage(
              translate('anime_episodes.player.errors.failed_to_play'),
            );
            navigation.goBack();
          }}
          onLoad={handleVideoLoad}
          onProgress={handleProgress}
          playInBackground
          ref={videoPlayer}
          resizeMode="contain"
          source={{
            uri: streamURL,
            headers: {
              Referer: referer,
            },
            metadata: {
              title: episodeTitle,
            },
          }}
          style={styles.absoluteFill}
        />
      ) : (
        <VideoPlayer
          allowsExternalPlayback
          disableFullscreen
          disableVolume
          doubleTapTime={130}
          fullscreen
          fullscreenAutorotate
          fullscreenOrientation="landscape"
          ignoreSilentSwitch="ignore"
          isFullscreen
          onBack={() => {
            // SystemNavigationBar.fullScreen(false);
            navigation.goBack();
          }}
          onError={(error: unknown) => {
            logger('VideoPlayer').warn('Error', error);
            reportError(error);
            setAndShowMessage(
              translate('anime_episodes.player.errors.failed_to_play'),
            );
            navigation.goBack();
          }}
          // onHideControls={() => SystemNavigationBar.immersive()}
          onLoad={handleVideoLoad}
          onProgress={handleProgress}
          pictureInPicture
          playInBackground
          resizeMode="contain"
          showDuration
          source={{
            uri: uri,
            headers: {
              Referer: referer,
            },
            metadata: {
              title: episodeTitle,
            },
          }}
          style={styles.absoluteFill}
          title={episodeTitle}
          // @ts-expect-error fix me
          videoRef={videoPlayer}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  buttons: {
    margin: 16,
  },
  absoluteFill: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  fullscreenVideo: {
    backgroundColor: 'black',
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    elevation: 1,
  },
});
